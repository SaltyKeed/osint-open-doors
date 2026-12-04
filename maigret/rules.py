"""Pure rules of the Maigret service: what it accepts and what it gives back (T15). Tested without network."""

import re
from urllib.parse import urlsplit

# Same rule as normalizePseudo on the site (src/server/domain/search-query.ts).
PSEUDO = re.compile(r"[a-z0-9._-]{1,40}")
# Stands for the pseudo in an address template; lower case, as urlsplit lowers the host.
SLOT = "pseudo-slot"


def clean_pseudo(value: object) -> str | None:
    if not isinstance(value, str):
        return None
    pseudo = value.strip().removeprefix("@").lower()
    return pseudo if PSEUDO.fullmatch(pseudo) and ".." not in pseudo else None


def site_hosts(sites: dict) -> tuple[set[str], set[str]]:
    """Hosts of the list (with and without www.), and the suffixes of sites giving each account a subdomain."""
    hosts: set[str] = set()
    suffixes: set[str] = set()
    for site in sites.values():
        host = urlsplit(site.get("url", "").replace("{username}", SLOT)).hostname or ""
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


def match_site(url: str, sites: dict) -> tuple[str, str] | None:
    """The site of the list whose address template gives this address, and the pseudo in it.

    /profile then runs Maigret on that site only: the service never opens the address it received.
    """
    parts = urlsplit(url)
    address = f"{(parts.hostname or '').removeprefix('www.')}{parts.path.rstrip('/')}".lower()
    for name, site in sites.items():
        template = urlsplit(site.get("url", "").replace("{username}", SLOT))
        pattern = f"{(template.hostname or '').removeprefix('www.')}{template.path.rstrip('/')}".lower()
        if SLOT not in pattern:
            continue
        regex = re.escape(pattern).replace(re.escape(SLOT), "([^/.]+)" if SLOT in (template.hostname or "") else "([^/]+)")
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
    return {"site": site_name, "url": url, **to_profile(ids)}
