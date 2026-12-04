import csv
import io
import re
from datetime import date, timedelta

import pytest
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile

from sales.models import CSVUpload
from sales.sample_data import COLUMNS, build_sample_csv, main
from sales.tasks import REQUIRED_COLUMNS, process_csv_upload

END = date(2026, 12, 15)


def parse(text):
    return list(csv.DictReader(io.StringIO(text)))


def import_text(settings, tmp_path, text):
    settings.MEDIA_ROOT = tmp_path  # test files go to a temporary folder
    user = get_user_model().objects.create_user(username="u1", password="x")
    upload = CSVUpload.objects.create(
        user=user,
        file=SimpleUploadedFile("sample.csv", text.encode("utf-8")),
    )
    process_csv_upload(upload.id)
    upload.refresh_from_db()
    return upload


def test_header_has_every_column_the_importer_needs():
    reader = csv.DictReader(io.StringIO(build_sample_csv(rows=5, end=END)))

    assert reader.fieldnames == list(COLUMNS)
    assert set(REQUIRED_COLUMNS) <= set(COLUMNS)


def test_builds_the_requested_number_of_rows():
    assert len(parse(build_sample_csv(rows=120, end=END))) == 120


def test_same_seed_gives_the_same_file_and_another_seed_a_different_one():
    first = build_sample_csv(rows=60, seed=7, end=END)

    assert build_sample_csv(rows=60, seed=7, end=END) == first
    assert build_sample_csv(rows=60, seed=8, end=END) != first


def test_order_numbers_are_unique():
    rows = parse(build_sample_csv(rows=300, end=END))

    numbers = [row["numero_pedido"] for row in rows]
    assert len(set(numbers)) == len(numbers)


def test_every_client_appears_and_some_order_more_than_once():
    rows = parse(build_sample_csv(rows=300, clients=20, end=END))

    documents = [row["documento_cliente"] for row in rows]
    assert len(set(documents)) == 20
    assert max(documents.count(d) for d in set(documents)) > 15


def test_orders_cover_the_last_twelve_months():
    rows = parse(build_sample_csv(rows=300, end=END))

    dates = [date.fromisoformat(row["data_pedido"]) for row in rows]
    assert max(dates) <= END
    assert min(dates) >= END - timedelta(days=365)
    assert len({(d.year, d.month) for d in dates}) >= 12


def test_status_mix_includes_cancelled_and_mostly_completed():
    rows = parse(build_sample_csv(rows=300, end=END))

    statuses = [row["status_pedido"] for row in rows]
    assert set(statuses) == {"Concluido", "Pendente", "Cancelado"}
    assert statuses.count("Concluido") > len(statuses) / 2


def test_amounts_are_positive_with_two_decimals():
    rows = parse(build_sample_csv(rows=100, end=END))

    for row in rows:
        assert re.fullmatch(r"\d+\.\d{2}", row["valor_pedido"])
        assert float(row["valor_pedido"]) > 0


@pytest.mark.django_db
def test_generated_file_imports_without_a_single_error(settings, tmp_path):
    upload = import_text(settings, tmp_path, build_sample_csv(rows=300, end=END))

    assert upload.status == "COMPLETED", upload.error_log
    assert upload.error_log == ""
    assert upload.total_records == 300
    assert upload.processed_records == 300


@pytest.mark.django_db
def test_bad_rows_are_reported_by_the_importer(settings, tmp_path):
    upload = import_text(
        settings, tmp_path, build_sample_csv(rows=50, bad_rows=3, end=END)
    )

    assert upload.status == "COMPLETED", upload.error_log
    assert len(upload.error_log.splitlines()) == 3
    assert upload.total_records == 50
    assert upload.processed_records == 47


def test_command_line_writes_the_file(tmp_path):
    output = tmp_path / "vendas_exemplo.csv"

    exit_code = main(["--rows", "10", "--seed", "1", "--output", str(output)])

    assert exit_code == 0
    assert len(parse(output.read_text(encoding="utf-8"))) == 10
