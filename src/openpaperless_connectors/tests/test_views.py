import pytest
from pytest_httpx import HTTPXMock
from rest_framework import status
from rest_framework.test import APIClient

ENDPOINT = "/api/openpaperless/"
SERVICE = "http://openpaperless:8080"


@pytest.fixture
def configured(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("OPENPAPERLESS_URL", SERVICE + "/")
    monkeypatch.setenv("OPENPAPERLESS_API_TOKEN", "secret-token")


@pytest.mark.api
@pytest.mark.django_db
class TestOpenPaperlessRelay:
    def test_list_relays_with_token(
        self,
        admin_client: APIClient,
        httpx_mock: HTTPXMock,
        configured: None,
    ) -> None:
        httpx_mock.add_response(
            url=f"{SERVICE}/api/connectors",
            match_headers={"Authorization": "Bearer secret-token"},
            json=[{"id": "free", "configured": True}],
        )
        response = admin_client.get(ENDPOINT)
        assert response.status_code == status.HTTP_200_OK
        assert response.data == [{"id": "free", "configured": True}]

    def test_actions_are_relayed(
        self,
        admin_client: APIClient,
        httpx_mock: HTTPXMock,
        configured: None,
    ) -> None:
        httpx_mock.add_response(
            method="PUT",
            url=f"{SERVICE}/api/connectors/free/credentials",
            match_json={"login": "fbx1", "password": "x"},
            json={"id": "free", "configured": True},
        )
        httpx_mock.add_response(
            method="POST",
            url=f"{SERVICE}/api/connectors/free/run",
            status_code=202,
            json={"id": "free", "running": True},
        )
        httpx_mock.add_response(
            method="POST",
            url=f"{SERVICE}/api/connectors/free/code",
            match_json={"code": "123456"},
            status_code=409,
            text="aucun code attendu pour ce connecteur",
            headers={"content-type": "text/plain"},
        )
        r = admin_client.put(
            f"{ENDPOINT}free/credentials/",
            {"login": "fbx1", "password": "x"},
            format="json",
        )
        assert r.status_code == status.HTTP_200_OK
        r = admin_client.post(f"{ENDPOINT}free/run/")
        assert r.status_code == status.HTTP_202_ACCEPTED
        r = admin_client.post(
            f"{ENDPOINT}free/code/",
            {"code": "123456"},
            format="json",
        )
        assert r.status_code == status.HTTP_409_CONFLICT
        assert r.data["detail"] == "aucun code attendu pour ce connecteur"

    def test_classification_is_relayed(
        self,
        admin_client: APIClient,
        httpx_mock: HTTPXMock,
        configured: None,
    ) -> None:
        httpx_mock.add_response(
            method="PUT",
            url=f"{SERVICE}/api/connectors/free/classification",
            match_json={"tags": [3], "owner": 1},
            json={"id": "free", "classification": {"tags": [3], "owner": 1}},
        )
        r = admin_client.put(
            f"{ENDPOINT}free/classification/",
            {"tags": [3], "owner": 1},
            format="json",
        )
        assert r.status_code == status.HTTP_200_OK
        assert r.data["classification"]["tags"] == [3]

    def test_not_configured(self, admin_client: APIClient, monkeypatch) -> None:
        monkeypatch.delenv("OPENPAPERLESS_URL", raising=False)
        response = admin_client.get(ENDPOINT)
        assert response.status_code == status.HTTP_503_SERVICE_UNAVAILABLE
        assert response.data["code"] == "not_configured"

    def test_unreachable(
        self,
        admin_client: APIClient,
        httpx_mock: HTTPXMock,
        configured: None,
    ) -> None:
        import httpx

        httpx_mock.add_exception(httpx.ConnectError("refused"))
        response = admin_client.get(ENDPOINT)
        assert response.status_code == status.HTTP_502_BAD_GATEWAY
        assert response.data["code"] == "unreachable"

    def test_a_refused_token_is_not_a_paperless_logout(
        self,
        admin_client: APIClient,
        httpx_mock: HTTPXMock,
        configured: None,
    ) -> None:
        httpx_mock.add_response(status_code=401, text="jeton invalide")
        response = admin_client.get(ENDPOINT)
        assert response.status_code == status.HTTP_502_BAD_GATEWAY
        assert response.data["code"] == "token_refused"

    def test_regular_user_is_refused(
        self,
        rest_api_client: APIClient,
        regular_user,
        configured: None,
    ) -> None:
        rest_api_client.force_authenticate(user=regular_user)
        response = rest_api_client.get(ENDPOINT)
        assert response.status_code == status.HTTP_403_FORBIDDEN

    def test_anonymous_is_refused(
        self,
        rest_api_client: APIClient,
        configured: None,
    ) -> None:
        response = rest_api_client.get(ENDPOINT)
        assert response.status_code in (
            status.HTTP_401_UNAUTHORIZED,
            status.HTTP_403_FORBIDDEN,
        )
