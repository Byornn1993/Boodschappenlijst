-- Ordo (B lists): winkel per boodschappen-item (Bjorns vraag 30/11: niet alles is voor de Lidl).
-- Uitvoeren in het Supabase-project "Ecosysteem 2" (Be Strong), één keer. Voegt alleen een kolom toe.
-- shop = naam van de winkel (bv. "Lidl", "Action"); leeg (null) = "Overal", te koop in elke winkel.
-- Bestaande items: shop blijft leeg, er verandert niets aan namen, volgorde of delen.
begin;
alter table public.lists_items add column shop text
  check (shop is null or char_length(btrim(shop)) between 1 and 40);
commit;
