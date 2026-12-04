import unittest

from rules import allowed_profile_url, clean_pseudo, match_site, site_answered, site_hosts, to_account, to_profile

# All values below are invented test data.

SITES = {
    "Exemple": {"url": "https://www.exemple.ch/u/{username}"},
    "Blogs": {"url": "https://{username}.blogs.ch"},
}


class CleanPseudoTest(unittest.TestCase):
    def test_cleans_like_the_site(self):
        self.assertEqual(clean_pseudo(" @Lea_Test "), "lea_test")

    def test_refuses_anything_else(self):
        for value in ("a b", "", "x" * 41, None, 42, "léa", "../etc"):
            self.assertIsNone(clean_pseudo(value), value)


class ProfileUrlTest(unittest.TestCase):
    hosts = site_hosts(SITES)

    def test_reads_the_hosts_and_subdomain_suffixes(self):
        self.assertEqual(self.hosts, ({"www.exemple.ch", "exemple.ch"}, {".blogs.ch"}))

    def test_accepts_an_address_of_the_list(self):
        self.assertEqual(allowed_profile_url("https://exemple.ch/u/lea", *self.hosts), "https://exemple.ch/u/lea")
        self.assertEqual(allowed_profile_url("https://lea.blogs.ch/", *self.hosts), "https://lea.blogs.ch/")
        # Some sites of the list are http only: the address is never opened, it only names a site.
        self.assertEqual(allowed_profile_url("http://exemple.ch/u/lea", *self.hosts), "http://exemple.ch/u/lea")

    def test_refuses_any_other_address(self):
        for value in (
            "ftp://exemple.ch/u/lea",
            "https://autre.ch/u/lea",
            "https://exemple.ch:8443/u/lea",
            "https://user@exemple.ch/u/lea",
            "https://127.0.0.1/u/lea",
            "https://localhost/u/lea",
            "https://a.b.blogs.ch/",
            "https://blogs.ch/",
            None,
            "pas une adresse",
        ):
            self.assertIsNone(allowed_profile_url(value, *self.hosts), value)


class MatchSiteTest(unittest.TestCase):
    def test_finds_the_site_and_the_pseudo_of_an_address(self):
        self.assertEqual(match_site("https://exemple.ch/u/Lea_Test/", SITES), ("Exemple", "lea_test"))
        self.assertEqual(match_site("https://www.exemple.ch/u/lea", SITES), ("Exemple", "lea"))
        self.assertEqual(match_site("https://lea.blogs.ch", SITES), ("Blogs", "lea"))

    def test_finds_nothing_for_another_address_or_a_bad_pseudo(self):
        for value in ("https://exemple.ch/autre/lea", "https://exemple.ch/u/lea/photos", "https://exemple.ch/u/l%20a", "https://autre.ch/u/lea"):
            self.assertIsNone(match_site(value, SITES), value)


class SiteAnsweredTest(unittest.TestCase):
    def test_counts_only_real_answers(self):
        self.assertTrue(site_answered(["UNKNOWN", "AVAILABLE"]))
        self.assertTrue(site_answered(["CLAIMED"]))

    def test_a_pseudo_refused_without_request_is_not_an_answer(self):
        # Maigret sets ILLEGAL locally (regexCheck): with the network blocked, it must still say unavailable.
        self.assertFalse(site_answered(["ILLEGAL", "UNKNOWN", "ILLEGAL"]))
        self.assertFalse(site_answered([]))


class AccountTest(unittest.TestCase):
    def test_keeps_only_the_whitelisted_fields(self):
        ids = {"fullname": "Léa Exemple", "image": "https://img.exemple.ch/a.png", "location": "Neuchâtel", "bio": "Salut", "follower_count": "12", "uid": "99"}
        self.assertEqual(
            to_account("Exemple", "https://exemple.ch/u/lea", ids),
            {"site": "Exemple", "url": "https://exemple.ch/u/lea", "name": "Léa Exemple", "photo": "https://img.exemple.ch/a.png", "location": "Neuchâtel", "bio": "Salut"},
        )

    def test_drops_a_photo_that_is_not_https_and_empty_values(self):
        self.assertEqual(to_account("Exemple", "https://exemple.ch/u/lea", {"image": "http://img.exemple.ch/a.png", "fullname": "  "}), {"site": "Exemple", "url": "https://exemple.ch/u/lea"})

    def test_profile_has_no_site_nor_url(self):
        self.assertEqual(to_profile({"fullname": "Léa", "uid": "1"}), {"name": "Léa"})


if __name__ == "__main__":
    unittest.main()
