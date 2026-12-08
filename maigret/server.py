"""Maigret service: two routes, reachable only by the site on the internal Docker network (T15).

Nothing is logged nor written: no access log, no print of a pseudo or of a page, logging disabled.
"""

import asyncio
import contextlib
import io
import json
import logging
import os

from aiohttp import web
from maigret.checking import maigret
from maigret.result import MaigretCheckStatus
from maigret.sites import MaigretDatabase

from rules import allowed_profile_url, clean_pseudo, match_site, site_answered, site_hosts, to_account, to_profile

logging.disable(logging.CRITICAL)

SITES_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sites.json")
# Under the 45 seconds of the site (callTimeoutMs), so that the accounts found so far still reach it.
TOTAL_SECONDS = 38
SITE_TIMEOUT_SECONDS = 5
MAX_CONNECTIONS = 100
PAGE_TIMEOUT_SECONDS = 10

# Maigret prints notes about its database while loading it: silenced, the service writes nothing.
with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
    DB = MaigretDatabase().load_from_path(SITES_PATH)
with open(SITES_PATH, encoding="utf-8") as file:
    _DATA = json.load(file)
SITES, ENGINES = _DATA["sites"], _DATA["engines"]
HOSTS, SUFFIXES = site_hosts(SITES)
LOGGER = logging.getLogger("maigret-service")


async def _json_body(request: web.Request) -> dict:
    try:
        body = await request.json()
    except (ValueError, UnicodeDecodeError):
        return {}
    return body if isinstance(body, dict) else {}


async def search(request: web.Request) -> web.Response:
    pseudo = clean_pseudo((await _json_body(request)).get("pseudo"))
    if pseudo is None:
        return web.Response(status=400)
    results: dict = {}
    # Filled as the sites answer: on the deadline, what was found so far is still given back.
    with contextlib.suppress(asyncio.TimeoutError), contextlib.redirect_stdout(io.StringIO()):
        await asyncio.wait_for(
            maigret(
                pseudo,
                DB.sites_dict,
                LOGGER,
                timeout=SITE_TIMEOUT_SECONDS,
                max_connections=MAX_CONNECTIONS,
                is_parsing_enabled=True,
                no_progressbar=True,
                output_container=results,
            ),
            TOTAL_SECONDS,
        )
    statuses = [(name, result.get("status")) for name, result in results.items()]
    # No site answered (network blocked, #67): "unavailable", never "nothing found".
    if not site_answered([status.status.name for _, status in statuses if status is not None]):
        return web.Response(status=502)
    accounts = [
        to_account(name, status.site_url_user, getattr(status, "ids_data", None) or {})
        for name, status in statuses
        if status is not None and status.status == MaigretCheckStatus.CLAIMED
    ]
    return web.json_response({"accounts": accounts})


async def profile(request: web.Request) -> web.Response:
    url = allowed_profile_url((await _json_body(request)).get("url"), HOSTS, SUFFIXES)
    # The address is never opened: it only names a site of the list and a pseudo, and Maigret checks that
    # site alone with its own address template (no SSRF through this route, T10).
    if url is None:
        return web.Response(status=400)
    # An address of a listed host that fits no template (another form of the address): nothing to read.
    match = match_site(url, SITES, ENGINES)
    if match is None:
        return web.Response(status=404)
    name, pseudo = match
    results: dict = {}
    with contextlib.suppress(asyncio.TimeoutError), contextlib.redirect_stdout(io.StringIO()):
        await asyncio.wait_for(
            maigret(
                pseudo,
                {name: DB.sites_dict[name]},
                LOGGER,
                timeout=PAGE_TIMEOUT_SECONDS,
                is_parsing_enabled=True,
                no_progressbar=True,
                output_container=results,
            ),
            PAGE_TIMEOUT_SECONDS + 2,
        )
    status = results.get(name, {}).get("status")
    # The site did not answer (network blocked, #67): "unavailable", not "nothing found".
    if status is None or not site_answered([status.status.name]):
        return web.Response(status=502)
    if status.status != MaigretCheckStatus.CLAIMED:
        return web.Response(status=404)
    found = to_profile(getattr(status, "ids_data", None) or {})
    # Found but nothing of the whitelist on the page (uCoz, XenForo, Mastodon give dates and counters only, #115):
    # nothing to read, as for an account not found.
    return web.json_response(found) if found else web.Response(status=404)


def app() -> web.Application:
    application = web.Application(client_max_size=4096)
    application.router.add_post("/search", search)
    application.router.add_post("/profile", profile)
    return application


if __name__ == "__main__":
    web.run_app(app(), host="0.0.0.0", port=8000, access_log=None, print=None)
