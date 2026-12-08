"""Builds sites.json, the frozen list of sites Maigret checks (T15).

Run by hand, never at start-up, with the data.json installed in the Maigret image (pinned version). The image
holds neither this script nor calibration.json: the folder is mounted, from the root of the repository:

    docker compose run --rm -v ./maigret:/work -w /work maigret python build_sites.py

Changing the Maigret version means running it again and reviewing the diff.
"""

import json
import os
import re
import sys
from urllib.parse import urlsplit

from rules import profile_template

EXCLUDED_TAGS = {"porn", "dating", "gambling"}

# The most visited sites only: all 9977 kept sites took more than 100 seconds per pseudo and most of them
# timed out; the first 2000 take about 22 seconds and find almost as many accounts as 3000 (T15).
TOP_SITES = 2000

# Big social networks: kept only if a real check without login found a known public account and said
# "absent" for an invented pseudo (T15, same rule as WhatsMyName in T11). Their protection and activation
# flags are then ignored.
SOCIAL = {
    "Discord", "Facebook", "Instagram", "LinkedIn", "Pinterest", "Snapchat",
    "Telegram", "Threads", "TikTok", "Twitter", "YouTube",
}
# Result of the check on 2026-12-04 (maigret 0.6.7): Instagram said "absent" for a known account, Discord found
# an invented pseudo, LinkedIn answered "unknown" instead of "absent".
CHECKED_SOCIAL = {"Facebook", "Pinterest", "Snapchat", "Telegram", "Threads", "TikTok", "Twitter", "YouTube"}

# Real check with two invented pseudos (calibration.json, 2026-12-04, T15): sites that found an account for one
# of them, and sites that answered "unknown" both times (dead, blocking robots, or too slow).
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "calibration.json"), encoding="utf-8") as _file:
    _CALIBRATION = json.load(_file)
FALSE_POSITIVES: set[str] = set(_CALIBRATION["false_positives"]) | set(_CALIBRATION["unreliable"])


# A key in an address (Maigret writes a few public ones in its data.json, for example for Disqus): the site is
# left out (gitleaks, T15). The public tokens Maigret writes in the headers of a few sites (the X web app) stay:
# they are the same for every Maigret user, and without them these sites do not answer.
KEY_IN_ADDRESS = re.compile(r"[?&](api_?key|access_token|token|key)=", re.IGNORECASE)


def keep_site(name: str, site: dict, checked_social: set[str] = CHECKED_SOCIAL, false_positives: set[str] = FALSE_POSITIVES) -> bool:
    if name in false_positives or site.get("disabled"):
        return False
    if any(KEY_IN_ADDRESS.search(site.get(field) or "") for field in ("url", "urlProbe")):
        return False
    if EXCLUDED_TAGS & set(site.get("tags", [])):
        return False
    if site.get("type", "username") != "username":
        return False
    # The real check beats the flags: Threads has a protection and Twitter an activation, both answered right.
    if name in SOCIAL:
        return name in checked_social
    return not site.get("protection") and not site.get("activation")


# An account address that is an API answering JSON, or a search page of the site: shown as an "account" on the
# trail, it means nothing to a visitor (#114). Checked on the path and the query, not the host ("research.ch").
NOT_A_PROFILE = re.compile(r"(^|[/_])api([/._]|$)|json|search|[?&]q=", re.IGNORECASE)


def is_profile_page(template: str) -> bool:
    parts = urlsplit(template)
    return not (parts.hostname or "").startswith("api.") and not NOT_A_PROFILE.search(f"{parts.path}?{parts.query}")


def build(data: dict, top: int = TOP_SITES) -> dict:
    sites, engines = data["sites"], data.get("engines", {})
    kept = [name for name, site in sites.items() if keep_site(name, site)]
    # A site without a rank comes last.
    best = sorted(kept, key=lambda name: sites[name].get("alexaRank") or float("inf"))[:top]
    # After the ranking: the place left is not taken by a site out of the calibrated top (T15).
    best = [name for name in best if is_profile_page(profile_template(sites[name], engines))]
    return {**data, "sites": {name: sites[name] for name in sorted(best)}}


if __name__ == "__main__":
    import maigret

    source = os.path.join(os.path.dirname(maigret.__file__), "resources", "data.json")
    with open(source, encoding="utf-8") as file:
        built = build(json.load(file))
    target = sys.argv[1] if len(sys.argv) > 1 else "sites.json"
    with open(target, "w", encoding="utf-8", newline="\n") as file:
        json.dump(built, file, ensure_ascii=False, indent=1)
        file.write("\n")
    print(f"{len(built['sites'])} sites written to {target}")
