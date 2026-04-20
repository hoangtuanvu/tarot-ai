import os
import tempfile
import unittest
from pathlib import Path

from scripts.seed_articles import extract_fallback_articles


class SeedArticlesParserTests(unittest.TestCase):
    def test_extracts_full_markdown_from_article_detail_blocks(self):
        source = """
const articlesData = {
  "sample-article": {
    id: "sample-article",
    title: 'Bai viet mau',
    description: 'Mo ta ngan',
    image: 'https://example.com/cover.jpg',
    tag: 'Healing',
    category: 'healing',
    readTime: '9 phút',
    date: 'Hôm nay',
    content: [
      { type: 'heading', level: 2, text: 'Muc lon' },
      { type: 'paragraph', text: 'Doan van voi **dam**.' },
      { type: 'list', items: ['Y mot', 'Y hai'] },
      {
        type: 'table',
        headers: ['Cot A', 'Cot B'],
        rows: [
          ['A1', 'B1'],
          ['A2', 'B2']
        ]
      },
      { type: 'quote', text: 'Thong diep quan trong', author: 'Tac gia' },
      { type: 'cta', text: 'Bat dau ngay', action: 'home' }
    ]
  }
};
"""

        with tempfile.TemporaryDirectory() as tmp_dir:
            source_path = Path(tmp_dir) / "ArticleDetailScreen.tsx"
            source_path.write_text(source, encoding="utf-8")
            old_env = os.environ.get("ARTICLES_SOURCE_FILE")
            os.environ["ARTICLES_SOURCE_FILE"] = str(source_path)
            try:
                records = extract_fallback_articles()
            finally:
                if old_env is None:
                    os.environ.pop("ARTICLES_SOURCE_FILE", None)
                else:
                    os.environ["ARTICLES_SOURCE_FILE"] = old_env

        self.assertEqual(len(records), 1)
        article = records[0]
        self.assertEqual(article["slug"], "sample-article")
        self.assertEqual(article["title_vi"], "Bai viet mau")
        self.assertEqual(article["title_en"], "Bai viet mau")
        self.assertEqual(article["read_time_minutes"], 9)
        self.assertTrue(article["is_published"])

        content_vi = article["content_vi"]
        self.assertIn("## Muc lon", content_vi)
        self.assertIn("- Y mot", content_vi)
        self.assertIn("| Cot A | Cot B |", content_vi)
        self.assertIn("> Thong diep quan trong", content_vi)
        self.assertIn("**Bat dau ngay**", content_vi)


if __name__ == "__main__":
    unittest.main()
