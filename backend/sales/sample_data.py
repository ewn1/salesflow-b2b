"""Generator of a realistic sample sales CSV for Sales Flow B2B.

Uses only the standard library, so it also runs outside Docker:

    python backend/sales/sample_data.py --rows 300 --output vendas_exemplo.csv

The same seed always produces the same file. Everything is fictional: company
names, e-mails, phone numbers and CNPJ numbers are random.
"""

import argparse
import csv
import io
import random
import sys
import unicodedata
from datetime import date, timedelta
from pathlib import Path

COLUMNS = (
    "documento_cliente",
    "nome_cliente",
    "email_cliente",
    "telefone_cliente",
    "segmento_cliente",
    "estado_cliente",
    "numero_pedido",
    "data_pedido",
    "valor_pedido",
    "categoria_produto",
    "status_pedido",
)

PREFIXES = tuple(
    (
        "Aurora,Horizonte,Vertice,Orion,Atlantica,Prisma,Nexo,Cumbuca,Delta,"
        "Pioneira,Vanguarda,Sinergia,Alvorada,Meridian,Boreal,Litoral,Planalto,"
        "Estrela,Mantiqueira,Concordia,Fenix,Imperial,Navegantes,Paineiras,"
        "Serra,Trevo,Uniao,Zenite,Alianca,Cascata"
    ).split(",")
)

SEGMENTS = (
    ("Tecnologia", "Tech"),
    ("Varejo", "Varejo"),
    ("Industria", "Industria"),
    ("Saude", "Saude"),
    ("Educacao", "Educacao"),
    ("Logistica", "Logistica"),
)

LEGAL_FORMS = ("Ltda", "S/A", "ME")

# state -> phone area code
STATES = {
    "SP": "11",
    "RJ": "21",
    "MG": "31",
    "PR": "41",
    "SC": "47",
    "RS": "51",
    "BA": "71",
    "PE": "81",
}

# category -> (minimum, maximum) order value in BRL
CATEGORIES = {
    "Licenca Anual": (4000, 15000),
    "Consultoria": (2500, 12000),
    "Suporte Mensal": (600, 3000),
    "Treinamento": (1500, 6000),
    "Hardware": (800, 9000),
}

# Labels as the importer expects them, with how often each one happens.
STATUSES = ("Concluido", "Pendente", "Cancelado")
STATUS_WEIGHTS = (78, 14, 8)

MAX_CLIENTS = len(PREFIXES) * len(SEGMENTS)


def slugify(text):
    ascii_text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return "".join(char for char in ascii_text.lower() if char.isalnum())


def month_start(end, months_back=11):
    """First day of the month `months_back` months before the month of `end`."""
    month_index = end.year * 12 + (end.month - 1) - months_back
    return date(month_index // 12, month_index % 12 + 1, 1)


def build_clients(rng, count):
    """Create `count` fictional clients with unique names and documents."""
    combinations = [(p, s) for p in PREFIXES for s in SEGMENTS]
    rng.shuffle(combinations)
    documents = set()
    clients = []
    for prefix, (segment, sector) in combinations[:count]:
        legal_form = rng.choice(LEGAL_FORMS)
        state = rng.choice(list(STATES))
        while True:
            document = f"{rng.randrange(10**8):08d}0001{rng.randrange(100):02d}"
            if document not in documents:
                documents.add(document)
                break
        slug = slugify(f"{prefix}{sector}")
        clients.append(
            {
                "documento_cliente": document,
                "nome_cliente": f"{prefix} {sector} {legal_form}",
                "email_cliente": f"compras@{slug}.com.br",
                "telefone_cliente": f"{STATES[state]}9{rng.randrange(10**8):08d}",
                "segmento_cliente": segment,
                "estado_cliente": state,
                # Some clients buy bigger tickets than others.
                "size": rng.uniform(0.7, 1.5),
            }
        )
    return clients


def corrupt(row, kind):
    """Break one field so the importer reports exactly one error for the row."""
    if kind == 0:
        row["valor_pedido"] = "12x0.00"
    elif kind == 1:
        row["data_pedido"] = "31/02/2026"
    elif kind == 2:
        row["status_pedido"] = "Atrasado"
    elif kind == 3:
        row["nome_cliente"] = ""
    else:
        row["documento_cliente"] = "123"


def build_sample_csv(rows=300, clients=20, bad_rows=0, seed=42, end=None):
    """Return the text of a sample CSV with `rows` orders from `clients` clients.

    The orders span the 12 calendar months that end at `end` (default: today)
    and grow over time. The first orders give every client at least one order,
    the rest favour a few big clients. `bad_rows` rows are made invalid on
    purpose, to show how the import reports errors.
    """
    if not 1 <= clients <= MAX_CLIENTS:
        raise ValueError(f"clients must be between 1 and {MAX_CLIENTS}")
    if rows < 1:
        raise ValueError("rows must be at least 1")
    if not 0 <= bad_rows <= rows:
        raise ValueError("bad_rows must be between 0 and rows")

    rng = random.Random(seed)
    end = end or date.today()
    clients = min(clients, rows)
    people = build_clients(rng, clients)

    # A few clients concentrate most of the orders (1/rank weights).
    weights = [1 / (rank + 1) ** 1.1 for rank in range(clients)]
    owners = list(range(clients)) + rng.choices(
        range(clients), weights=weights, k=rows - clients
    )

    start = month_start(end)
    span = (end - start).days
    # Later days are more likely, so monthly revenue grows over the period.
    day_weights = [1 + 1.5 * day / span for day in range(span + 1)]
    days = rng.choices(range(span + 1), weights=day_weights, k=rows)

    orders = sorted(zip(days, owners, strict=True))
    statuses = rng.choices(STATUSES, weights=STATUS_WEIGHTS, k=rows)

    records = []
    for number, ((day, owner), status) in enumerate(
        zip(orders, statuses, strict=True), start=1
    ):
        client = people[owner]
        order_date = start + timedelta(days=day)
        category = rng.choice(list(CATEGORIES))
        low, high = CATEGORIES[category]
        amount = rng.uniform(low, high) * client["size"]
        record = {column: client.get(column, "") for column in COLUMNS}
        record.update(
            numero_pedido=f"PED-{order_date.year}-{number:04d}",
            data_pedido=order_date.isoformat(),
            valor_pedido=f"{amount:.2f}",
            categoria_produto=category,
            status_pedido=status,
        )
        records.append(record)

    for position, index in enumerate(rng.sample(range(rows), bad_rows)):
        corrupt(records[index], position % 5)

    buffer = io.StringIO()
    writer = csv.DictWriter(buffer, fieldnames=COLUMNS, lineterminator="\n")
    writer.writeheader()
    writer.writerows(records)
    return buffer.getvalue()


def main(argv=None):
    parser = argparse.ArgumentParser(
        description="Generate a sample sales CSV for the Sales Flow B2B import."
    )
    parser.add_argument("--rows", type=int, default=300, help="number of orders")
    parser.add_argument("--clients", type=int, default=20, help="number of clients")
    parser.add_argument(
        "--bad-rows",
        type=int,
        default=0,
        help="rows made invalid on purpose, to see the import errors",
    )
    parser.add_argument("--seed", type=int, default=42, help="same seed, same file")
    parser.add_argument(
        "--end",
        type=date.fromisoformat,
        default=None,
        help="last day of the period, YYYY-MM-DD (default: today)",
    )
    parser.add_argument("--output", default="vendas_exemplo.csv", help="file to write")
    args = parser.parse_args(argv)

    text = build_sample_csv(
        rows=args.rows,
        clients=args.clients,
        bad_rows=args.bad_rows,
        seed=args.seed,
        end=args.end,
    )
    Path(args.output).write_text(text, encoding="utf-8")
    print(f"Wrote {args.rows} rows to {args.output}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
