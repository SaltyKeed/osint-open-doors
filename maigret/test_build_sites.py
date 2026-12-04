import unittest

from build_sites import build, keep_site

# All sites below are invented test data.

PLAIN = {"url": "https://exemple.ch/{username}", "checkType": "status_code", "tags": ["forum"]}


class KeepSiteTest(unittest.TestCase):
    def test_keeps_a_plain_site(self):
        self.assertTrue(keep_site("Exemple", PLAIN))

    def test_drops_adult_dating_and_gambling_sites(self):
        for tag in ("porn", "dating", "gambling"):
            self.assertFalse(keep_site("Exemple", {**PLAIN, "tags": ["forum", tag]}), tag)

    def test_drops_disabled_protected_and_activation_sites(self):
        self.assertFalse(keep_site("Exemple", {**PLAIN, "disabled": True}))
        self.assertFalse(keep_site("Exemple", {**PLAIN, "protection": ["tls_fingerprint"]}))
        self.assertFalse(keep_site("Exemple", {**PLAIN, "activation": {"method": "x"}}))

    def test_drops_sites_searching_another_kind_of_id(self):
        self.assertFalse(keep_site("Exemple", {**PLAIN, "type": "steam_id"}))
        self.assertTrue(keep_site("Exemple", {**PLAIN, "type": "username"}))

    def test_keeps_a_social_network_only_if_it_passed_the_real_check(self):
        self.assertFalse(keep_site("Instagram", PLAIN, checked_social=set()))
        self.assertTrue(keep_site("Instagram", {**PLAIN, "protection": ["tls_fingerprint"]}, checked_social={"Instagram"}))
        self.assertTrue(keep_site("Twitter", {**PLAIN, "activation": {"method": "twitter"}}, checked_social={"Twitter"}))

    def test_drops_a_site_whose_address_holds_a_key(self):
        # A key written by Maigret in its data.json is not ours, but it must not be in this repository (gitleaks).
        for field, value in (("urlProbe", "https://api.exemple.ch/u?user={username}&api_key=abc123"), ("url", "https://exemple.ch/{username}?access_token=x")):
            self.assertFalse(keep_site("Exemple", {**PLAIN, field: value}), field)
        self.assertTrue(keep_site("Exemple", {**PLAIN, "urlProbe": "https://api.exemple.ch/u?user={username}"}))

    def test_drops_a_site_that_found_an_invented_pseudo(self):
        self.assertFalse(keep_site("Exemple", PLAIN, false_positives={"Exemple"}))


class BuildTest(unittest.TestCase):
    def test_keeps_the_other_keys_and_sorts_the_sites(self):
        data = {"engines": {"e": {}}, "tags": ["forum"], "sites": {"B": PLAIN, "A": PLAIN, "C": {**PLAIN, "disabled": True}}}
        built = build(data)
        self.assertEqual(list(built["sites"]), ["A", "B"])
        self.assertEqual(built["engines"], {"e": {}})
        self.assertEqual(built["tags"], ["forum"])

    def test_keeps_the_best_ranked_sites_only(self):
        ranked = {"Rare": {**PLAIN, "alexaRank": 9000}, "Top": {**PLAIN, "alexaRank": 3}, "NoRank": PLAIN, "Mid": {**PLAIN, "alexaRank": 50}}
        built = build({"sites": ranked}, top=2)
        self.assertEqual(list(built["sites"]), ["Mid", "Top"])


if __name__ == "__main__":
    unittest.main()
