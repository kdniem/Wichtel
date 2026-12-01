// Symbol zu einem Wunsch aus dem Namen ableiten. Reihenfolge zählt: Spezielles vor Allgemeinem.
export type IconKey =
  | 'gift' | 'bricks' | 'gamepad' | 'puzzle' | 'book' | 'headphones' | 'music' | 'camera' | 'phone' | 'laptop'
  | 'watch' | 'jewelry' | 'glasses' | 'shirt' | 'shoe' | 'bike' | 'ball' | 'backpack' | 'suitcase' | 'bag'
  | 'coffee' | 'drink' | 'sweet' | 'kitchen' | 'tools' | 'paint' | 'plant' | 'candle' | 'lamp' | 'teddy' | 'ticket';

export const ICON_LABEL: Record<IconKey, string> = {
  gift: 'Geschenk', bricks: 'Bausteine', gamepad: 'Spiele', puzzle: 'Puzzle und Spiele', book: 'Buch', headphones: 'Audio',
  music: 'Musik', camera: 'Kamera', phone: 'Handy', laptop: 'Computer', watch: 'Uhr', jewelry: 'Schmuck', glasses: 'Brille',
  shirt: 'Kleidung', shoe: 'Schuhe', bike: 'Fahrrad', ball: 'Sport', backpack: 'Rucksack', suitcase: 'Reise', bag: 'Tasche',
  coffee: 'Kaffee und Tee', drink: 'Getränke', sweet: 'Süßes', kitchen: 'Küche', tools: 'Werkzeug', paint: 'Basteln und Malen',
  plant: 'Pflanzen', candle: 'Wellness und Duft', lamp: 'Wohnen', teddy: 'Spielzeug', ticket: 'Gutschein und Tickets',
};

const RULES: [IconKey, RegExp][] = [
  ['bricks', /lego|klemmbaustein|bausteine|playmobil|duplo/],
  ['gamepad', /playstation|\bps[345]\b|xbox|nintendo|\bswitch\b|konsole|gaming|zocken|videospiel|controller|steam/],
  ['puzzle', /puzzle|rätsel|raetsel|brettspiel|gesellschaftsspiel|kartenspiel|\bspiel\b|schach|catan/],
  ['book', /buch|bücher|roman|krimi|thriller|lesen|comic|manga|bildband|lexikon|atlas/],
  ['headphones', /kopfhörer|kopfhoerer|headphone|airpods|earbuds|in-ear|lautsprecher|soundbar|musikbox/],
  ['music', /gitarre|klavier|keyboard|ukulele|flöte|geige|schlagzeug|instrument|vinyl|schallplatte|\bcd\b|musik|plattenspieler/],
  ['camera', /kamera|camera|polaroid|gopro|objektiv|fotoapparat|instax|drohne/],
  ['phone', /handy|smartphone|iphone|telefon|powerbank|ladekabel|ladegerät/],
  ['laptop', /laptop|notebook|macbook|computer|tastatur|\bmaus\b|\bpc\b|tablet|ipad|monitor|kindle|e-?reader|festplatte|\bssd\b/],
  ['watch', /\buhr\b|smartwatch|apple.?watch|armbanduhr|garmin|wecker/],
  ['jewelry', /schmuck|\bkette\b|halskette|silberkette|goldkette|fußkette|\bring\b|ohrring|armband|anhänger|brosche/],
  ['glasses', /brille/],
  ['shirt', /pullover|pulli|shirt|jacke|\bhose\b|mantel|kleid|schal|mütze|muetze|socken|handschuh|hoodie|jeans|weste|bluse|hemd|pyjama|schlafanzug|bademantel|kleidung|gürtel/],
  ['shoe', /schuh|sneaker|stiefel|pantoffel|sandale|slipper/],
  ['bike', /fahrrad|\bbike\b|e-?bike|\brad\b|skateboard|scooter|\broller\b/],
  ['ball', /fußball|fussball|\bball\b|basketball|tennis|golf|handball|volleyball|sport|yoga|fitness|hantel|laufen|joggen|schwimm|\bski|schlittschuh|training/],
  ['backpack', /rucksack|schulranzen|trekking|zelt|schlafsack/],
  ['suitcase', /koffer|reise|urlaub|trolley|kurztrip|city.?trip|hotel/],
  ['bag', /handtasche|tasche|geldbörse|portemonnaie|beutel|shopper/],
  ['coffee', /kaffee|espresso|tasse|becher|\btee\b|teekanne|barista|kapsel|kakao|thermoskanne|trinkflasche/],
  ['drink', /wein|sekt|prosecco|champagner|bier|\bgin\b|whisky|whiskey|\brum\b|likör|likoer|cocktail|glühwein|wodka|getränk|schnaps|karaffe/],
  ['sweet', /schokolade|praline|keks|plätzchen|plaetzchen|kuchen|torte|backen|bonbon|süßigkeit|gummibär|lebkuchen|stollen|konfekt|\beis\b|snack|nüsse/],
  ['kitchen', /pfanne|\btopf\b|messer|kochen|küche|kueche|mixer|thermomix|air.?fryer|heißluft|toaster|grill|pfeffermühle|schneidebrett|waage|kaffeemaschine|waffeleisen|raclette|fondue|besteck|geschirr|teller/],
  ['tools', /werkzeug|bohrer|akkuschrauber|hammer|schrauben|säge|zange|heimwerk|multitool|taschenmesser/],
  ['paint', /malen|farben|pinsel|zeichnen|basteln|buntstift|stifte|aquarell|acryl|skizze|kalligraf|knetmasse|stricken|häkeln|nähen|wolle|nähmaschine/],
  ['plant', /pflanze|blume|garten|samen|kaktus|vase|blumenstrauß|monstera|saatgut|gießkanne|kräuter|bonsai/],
  ['candle', /kerze|duft|seife|wellness|massage|creme|parfum|kosmetik|\bspa\b|badesalz|badezusatz|shampoo|rasierer|bartpflege|lotion|diffuser|sauna|aroma/],
  ['lamp', /lampe|leuchte|lichterkette|nachtlicht|deko|bilderrahmen|kerzenständer|kissen|decke|bettwäsche|teppich|poster|wandbild|regal|möbel|sessel|sofa/],
  ['teddy', /kuscheltier|teddy|puppe|plüsch|stofftier|spielzeug|barbie|schleich|baby|bobbycar/],
  ['ticket', /ticket|konzert|kino|theater|eintritt|musical|festival|gutschein|geschenkkarte|geld|voucher|abo|mitgliedschaft|streaming|netflix|spotify|disney|karte\b/],
];

export function iconKeyFor(title: string): IconKey {
  const t = title.toLowerCase();
  return RULES.find(([, re]) => re.test(t))?.[0] ?? 'gift';
}
