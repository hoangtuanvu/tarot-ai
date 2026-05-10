INSERT INTO decks (slug, name, description, deck_metadata, cover_image_url, is_public, created_at)
VALUES (
  'rider-waite-smith',
  'Rider–Waite–Smith',
  'Classic Rider–Waite–Smith tarot deck (78 cards)',
  '{"edition":"Original","artist":"Pamela Colman Smith","year":1909, "license":"public-domain?"}'::jsonb,
  'images/decks/rws/cover.jpg',
  true,
  now()
);
