"""Relay between the Connectors page and the OpenPaperless service.

The browser never talks to OpenPaperless directly: Paperless holds the service URL and
its API token (OPENPAPERLESS_URL, OPENPAPERLESS_API_TOKEN) and only staff users reach
this relay. See OPENPAPERLESS.md at the repository root.
"""

from __future__ import annotations

import os
from enum import StrEnum

import httpx
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ViewSet

from documents.permissions import PaperlessAdminPermissions

TIMEOUT_SECONDS = 30
NOT_CONFIGURED = "OpenPaperless is not configured: set OPENPAPERLESS_URL and OPENPAPERLESS_API_TOKEN."
UNREACHABLE = "OpenPaperless is unreachable."
TOKEN_REFUSED = "OpenPaperless refused OPENPAPERLESS_API_TOKEN."


class RelayError(StrEnum):
    """Why the relay could not answer. The Connectors page shows its own text for each code,
    in the user's language; `detail` stays in English for the logs."""

    not_configured = "not_configured"
    unreachable = "unreachable"
    token_refused = "token_refused"


def service() -> tuple[str, str] | None:
    url = os.environ.get("OPENPAPERLESS_URL", "").rstrip("/")
    token = os.environ.get("OPENPAPERLESS_API_TOKEN", "")
    return (url, token) if url and token else None


def relay(method: str, path: str, payload: dict | None = None) -> Response:
    """Forwards one call and returns OpenPaperless' answer with its status code."""
    target = service()
    if target is None:
        return Response(
            {"detail": NOT_CONFIGURED, "code": RelayError.not_configured},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )
    url, token = target
    try:
        r = httpx.request(
            method,
            f"{url}/api/connectors{path}",
            json=payload,
            headers={"Authorization": f"Bearer {token}"},
            timeout=TIMEOUT_SECONDS,
        )
    except httpx.HTTPError:
        return Response(
            {"detail": UNREACHABLE, "code": RelayError.unreachable},
            status=status.HTTP_502_BAD_GATEWAY,
        )
    if r.status_code == status.HTTP_401_UNAUTHORIZED:
        # Not relayed as 401: Paperless' own pages would take it for an expired session.
        return Response(
            {"detail": TOKEN_REFUSED, "code": RelayError.token_refused},
            status=status.HTTP_502_BAD_GATEWAY,
        )
    if r.headers.get("content-type", "").startswith("application/json"):
        return Response(r.json(), status=r.status_code)
    return Response({"detail": r.text}, status=r.status_code)


# A relay to the OpenPaperless service, used by the Connectors page only: it has no
# serializer of its own and is kept out of Paperless' public API schema.
@extend_schema(exclude=True)
class OpenPaperlessViewSet(ViewSet):
    permission_classes = (IsAuthenticated, PaperlessAdminPermissions)
    lookup_value_regex = "[a-z0-9-]+"

    def list(self, request):
        return relay("GET", "")

    @action(detail=True, methods=["put"])
    def credentials(self, request, pk=None):
        return relay("PUT", f"/{pk}/credentials", request.data)

    @action(detail=True, methods=["put"])
    def enabled(self, request, pk=None):
        return relay("PUT", f"/{pk}/enabled", request.data)

    @action(detail=True, methods=["put"])
    def classification(self, request, pk=None):
        return relay("PUT", f"/{pk}/classification", request.data)

    @action(detail=True, methods=["post"])
    def run(self, request, pk=None):
        return relay("POST", f"/{pk}/run")

    @action(detail=True, methods=["post"])
    def code(self, request, pk=None):
        return relay("POST", f"/{pk}/code", request.data)
