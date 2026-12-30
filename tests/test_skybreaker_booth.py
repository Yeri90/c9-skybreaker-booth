import json
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"


class TestSkybreakerOfflineBooth(unittest.TestCase):
    def test_zero_external_cdn_dependencies_for_offline_venue_wifi(self):
        html = (DOCS / "index.html").read_text(encoding="utf-8")
        # Ensure zero external <script src="http..."> or <link href="http..."> tags
        ext_refs = re.findall(r'(?:src|href)=["\']https?://', html, flags=re.IGNORECASE)
        # Only the topbar GitHub repo anchor is allowed to be an https link
        non_anchor_ext = [
            m for m in re.findall(r'<(?:script|link|img|audio)[^>]+(?:src|href)=["\']https?://[^"\']+', html, flags=re.I)
        ]
        self.assertEqual(non_anchor_ext, [], "Offline booth game must have zero external script/CSS/font/audio CDN refs!")

    def test_service_worker_precaches_every_game_asset(self):
        sw = (DOCS / "sw.js").read_text(encoding="utf-8")
        for required_asset in ("./index.html", "./manifest.json", "./audio_synth.js", "./game.js"):
            self.assertIn(required_asset, sw)
            self.assertTrue((DOCS / required_asset.lstrip("./")).exists())

    def test_pwa_manifest_valid_standalone_kiosk(self):
        manifest = json.loads((DOCS / "manifest.json").read_text(encoding="utf-8"))
        self.assertEqual(manifest["display"], "standalone")
        self.assertIn("SKYBREAKER", manifest["name"])

    def test_original_ip_and_bounded_object_pools(self):
        js = (DOCS / "game.js").read_text(encoding="utf-8")
        # Verify particle pool cap exists to prevent 60-FPS GC stutter during all-day booth operation
        self.assertIn("game.particles.length >= 180", js)
        # Verify zero Riot Games character/weapon names in game runtime
        lower_js = js.lower()
        for forbidden in ("jett", "vandal", "phantom", "cypher", "killjoy", "summoner's rift", "ahri", "yasuo"):
            self.assertNotIn(forbidden, lower_js, f"Category 3 game must remain 100% original IP (found {forbidden})")


if __name__ == "__main__":
    unittest.main()
