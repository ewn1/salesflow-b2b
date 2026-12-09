from decimal import ROUND_HALF_UP, Decimal

from django.db.models import Count, Sum
from django.db.models.functions import TruncMonth
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import generics, serializers
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .filters import OrderFilter
from .models import Order

TWO_PLACES = Decimal("0.01")
DEFAULT_TOP_CLIENTS = 5
MAX_TOP_CLIENTS = 50


def money(value):
    """Format a Decimal as a string with two places (commercial rounding)."""
    return str(value.quantize(TWO_PLACES, rounding=ROUND_HALF_UP))


class DashboardBaseView(generics.GenericAPIView):
    """Shared rules for every dashboard endpoint.

    Only the logged-in user's orders count, cancelled orders never count as
    revenue, and the same period filters used by the orders list apply.
    """

    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend]
    filterset_class = OrderFilter

    def get_queryset(self):
        return Order.objects.filter(client__user=self.request.user).exclude(
            status="CANCELLED"
        )


class DashboardSummaryView(DashboardBaseView):
    def get(self, request):
        orders = self.filter_queryset(self.get_queryset())
        totals = orders.aggregate(
            revenue=Sum("total_amount"),
            orders_count=Count("pk"),
            active_clients=Count("client", distinct=True),
        )

        revenue = totals["revenue"] or Decimal("0")
        orders_count = totals["orders_count"]
        average_ticket = revenue / orders_count if orders_count else Decimal("0")

        return Response(
            {
                "revenue": money(revenue),
                "orders_count": orders_count,
                "average_ticket": money(average_ticket),
                "active_clients": totals["active_clients"],
            }
        )


class SalesByMonthView(DashboardBaseView):
    def get(self, request):
        rows = (
            self.filter_queryset(self.get_queryset())
            .annotate(month=TruncMonth("order_date"))
            .values("month")
            .annotate(revenue=Sum("total_amount"), orders_count=Count("pk"))
            .order_by("month")
        )

        return Response(
            [
                {
                    "month": row["month"].strftime("%Y-%m"),
                    "revenue": money(row["revenue"]),
                    "orders_count": row["orders_count"],
                }
                for row in rows
            ]
        )


class GroupedSalesView(DashboardBaseView):
    """Revenue and orders count per value of one field, biggest first.

    Subclasses only say which field to group by and the name of that value
    in the response. A missing value (blank in the CSV) goes out as null, so
    the front end chooses the words to show for it.
    """

    group_field = None
    label = None

    def get(self, request):
        rows = (
            self.filter_queryset(self.get_queryset())
            .values(self.group_field)
            .annotate(revenue=Sum("total_amount"), orders_count=Count("pk"))
            .order_by("-revenue", self.group_field)
        )

        return Response(
            [
                {
                    self.label: row[self.group_field] or None,
                    "revenue": money(row["revenue"]),
                    "orders_count": row["orders_count"],
                }
                for row in rows
            ]
        )


class SalesByCategoryView(GroupedSalesView):
    group_field = "product_category"
    label = "category"


class SalesByStateView(GroupedSalesView):
    # The state belongs to the client, so it is read through the order's client.
    group_field = "client__state"
    label = "state"


class SalesBySegmentView(GroupedSalesView):
    group_field = "client__segment"
    label = "segment"


class TopClientsParams(serializers.Serializer):
    """Validates the query string of the top clients endpoint."""

    limit = serializers.IntegerField(
        min_value=1, max_value=MAX_TOP_CLIENTS, default=DEFAULT_TOP_CLIENTS
    )


class TopClientsView(DashboardBaseView):
    def get(self, request):
        params = TopClientsParams(data=request.query_params)
        params.is_valid(raise_exception=True)
        limit = params.validated_data["limit"]

        rows = (
            self.filter_queryset(self.get_queryset())
            .values("client_id", "client__name")
            .annotate(revenue=Sum("total_amount"), orders_count=Count("pk"))
            .order_by("-revenue", "client__name", "client_id")[:limit]
        )

        return Response(
            [
                {
                    "client_id": row["client_id"],
                    "name": row["client__name"],
                    "revenue": money(row["revenue"]),
                    "orders_count": row["orders_count"],
                }
                for row in rows
            ]
        )
