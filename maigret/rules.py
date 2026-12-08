"""Pure rules of the Maigret service: what it accepts and what it gives back (T15). Tested without network."""

import re
from urllib.parse import urlsplit

# Same rule as normalizePseudo on the site (src/server/domain/search-query.ts): what one accepts, the other does.
PSEUDO = re.compile(r"(?=.*[a-z0-9])[a-z0-9._-]{1,40}")
# Stands for the pseudo in an address template; lower case, as urlsplit lowers the host.
SLOT = "pseudo-slot"


def clean_pseudo(value: object) -> str | None:
    if not isinstance(value, str):
        return None
    pseudo = value.strip().removeprefix("@").lower()
    return pseudo if PSEUDO.fullmatch(pseudo) else None


def site_hosts(sites: dict) -> tuple[set[str], set[str]]:
    """Hosts of the list (with and without www.), and the suffixes of sites giving each account a subdomain."""
    hosts: set[str] = set()
    suffixes: set[str] = set()
    for site in sites.values():
        # Every engine template starts with {urlMain}: the host of a site run by an engine is the host of urlMain.
        host = urlsplit((site.get("url") or site.get("urlMain", "")).replace("{username}", SLOT)).hostname or ""
        if SLOT in host:
            suffixes.add(host.split(SLOT, 1)[1])
        elif host:
            bare = host.removeprefix("www.")
            hosts.update({bare, f"www.{bare}"})
    return hosts, suffixes


def allowed_profile_url(value: object, hosts: set[str], suffixes: set[str]) -> str | None:
    """http(s), a host of the list, no port nor user. The address is never opened: it only names a site."""
    if not isinstance(value, str):
        return None
    try:
        url = urlsplit(value)
        port = url.port
    except ValueError:
        return None
    host = (url.hostname or "").lower()
    if url.scheme not in ("http", "https") or port is not None or url.username or url.password or not host:
        return None
    if host in hosts:
        return value
    # One label before the suffix: "lea.blogs.ch", never "a.b.blogs.ch".
    if any(host.endswith(s) and host[: -len(s)] and "." not in host[: -len(s)] for s in suffixes):
        return value
    return None


def site_answered(status_names: list[str]) -> bool:
    """True when at least one site really answered. ILLEGAL is set by Maigret without any request (the pseudo
    does not fit the site's rule): with the network blocked it would hide an "unavailable" (#67)."""
    return any(name in ("CLAIMED", "AVAILABLE") for name in status_names)


def profile_template(site: dict, engines: dict) -> str:
    """The account address template of a site, as Maigret builds it: its own url, else the one of its engine."""
    template = site.get("url") or engines.get(site.get("engine"), {}).get("site", {}).get("url", "")
    return template.replace("{urlMain}", site.get("urlMain", "")).replace("{urlSubpath}", site.get("urlSubpath", ""))


def _compared(parts) -> str:
    """Host without www., path without the last slash, and the query (forum engines put the pseudo there)."""
    query = f"?{parts.query}" if parts.query else ""
    return f"{(parts.hostname or '').removeprefix('www.')}{parts.path.rstrip('/')}{query}".lower()


def match_site(url: str, sites: dict, engines: dict) -> tuple[str, str] | None:
    """The site of the list whose address template gives this address, and the pseudo in it.

    /profile then runs Maigret on that site only: the service never opens the address it received.
    """
    address = _compared(urlsplit(url))
    for name, site in sites.items():
        template = urlsplit(profile_template(site, engines).replace("{username}", SLOT))
        pattern = _compared(template)
        if SLOT not in pattern:
            continue
        if SLOT in (template.hostname or ""):
            slot = "([^/.]+)"
        elif SLOT in template.query:
            slot = "([^&/#]+)"
        else:
            slot = "([^/?]+)"
        regex = re.escape(pattern).replace(re.escape(SLOT), slot)
        found = re.fullmatch(regex, address)
        pseudo = clean_pseudo(found.group(1)) if found else None
        if pseudo:
            return name, pseudo
    return None


def _clean(value: object) -> str | None:
    return value.strip() if isinstance(value, str) and value.strip() else None


def to_profile(ids: dict) -> dict:
    """Whitelist of what a profile page gives (T10): name, https photo, place, bio. Nothing else is kept."""
    profile = {"name": _clean(ids.get("fullname")), "location": _clean(ids.get("location")), "bio": _clean(ids.get("bio"))}
    photo = _clean(ids.get("image"))
    if photo and photo.startswith("https://"):
        profile["photo"] = photo
    return {key: value for key, value in profile.items() if value}


def to_account(site_name: str, url: str, ids: dict) -> dict:
    """An account found by pseudo: no bio, it may be a stranger's and is not kept by the site (T7, T10)."""
    return {"site": site_name, "url": url, **{key: value for key, value in to_profile(ids).items() if key != "bio"}}
