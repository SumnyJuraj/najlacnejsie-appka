// Slovnik potravin: podla neho sa porovnava "rovnake s rovnakym" a funguje hladanie.
// [id, nazov, skupiny, jednotka, ano, nie, dalsie slova na hladanie]
export const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9%.,]+/g, ' ').replace(/(^|\s)[.,%]+|[.,]+(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();

const UPRAVENE = 'strips|obalovan|cordon|nugget|vyprazan|vysmazan|smazen|burger|pecene|pecena|peceny|grilovan|pasteta|natierk|salam|sunk|parky|parok|klobas|konzerv|polievka|chips|chrumk|prichut|salat|sendvic|bageta|krem|mortadel|mrazen|hotov|omack|pizza|ravioli|marinovan|sekan|susen|jerky|gyros|kebab|tocen';
const SLADKE = 'cokolad|keks|oplatk|horalk|susienk|tycin|zmrzlin|puding|dezert|kolac|babovk|croissant|cukrik|napoln|krem|muffin|donut|rezy|pralin|bonbon|salonk|granol|musli|kasa|kapsick';
// Prichute a znacky, ktore maju v nazve ovocie alebo zeleninu, ale ovocie to nie je ("vodka citrón", "pringles paprika").
const NIE_OVOCIE = 'vodka|\\bgin\\b|liker|borovick|\\brum\\b|birell|pepsi|mattoni|gemerka|magnesia|hello|happy day|cappy|dovska|studna|\\bduck\\b|platinum|lays|pringles|haribo|\\bhell\\b|monster|tiger|semtex|moscato|becherov|nicolaus|puding|dzem|gerber|kaps|corny|casali|sedita|hasler|teekanne|popradsk|drwitt|algida|zvol\\b|milko|dalfour|bonduelle|vitana|kotanyi|robby|finlandia|\\bdove\\b|\\braxi|pom b|absolut|koniferum|relax|onigiri|nalev|natur farm|franz josef|savoury|szegedi|gulas|plnen|\\d% ?$|0,0|energy|water|raspberry|720|jog\\b|oblat|kreker|biele? cok|sprcha?';
const D = [
  ['krmivo', 'Krmivo pre zvieratá', 'zvierata', 'kg', 'pre (psa|psy|macky|macku|psov)|krmivo|whiskas|felix|pedigree|friskies|darling|purina|minkas|one sensitive|vita hearts|cat (stick|liquid)|gourmet (gold|kaps)|poesie|sheba|kitekat|zooroyal|gourmet pasteta|granule|kapsicky pre|perfect fit|dreamies', '', 'psy macky granule konzerva pre psa'],
  // --- hydina ---
  ['kura-stvrte', 'Kuracie štvrtky', 'kuracie maso|maso', 'kg', 'kurac\\w*( \\w+)? stvrt|kura \\w+ stvrt|stvrt\\w* kurac', 'pecen[ey]', 'kuracie stvrte stvrtky zadna stvrtka'],
  ['kura-stehna', 'Kuracie stehná', 'kuracie maso|maso', 'kg', 'kurac\\w*( \\w+){0,3} (steh|palick)|steh\\w*( \\w+){0,2} kurac|kura\\w* rezn\\w* steh', 'smaky|chips|' + UPRAVENE.replace('mrazen|', ''), 'kuracie stehna stehenne rezne palicky horne dolne'],
  ['kura-kridla', 'Kuracie krídla', 'kuracie maso|maso', 'kg', 'kurac\\w*( \\w+)? kridl|kridl\\w* kurac', UPRAVENE, 'kuracie kridla kridelka'],
  ['kura-pecen', 'Kuracia pečeň a vnútornosti', 'pecen|kuracie maso|maso', 'kg', 'kurac\\w* (pecien|peceni|pecen\\b|pecene\\b|zaludk|srdc|drob)', 'pasteta|natierk|steh|kridl|prs|rezn', 'kuracia pecen peciene pecienky pecienka zaludky srdcia'],
  ['pecen-brav', 'Bravčová pečeň', 'pecen|bravcove maso|maso', 'kg', 'bravc\\w* pec(en\\b|ien)', 'pasteta|natierk', 'bravcova pecen pecienka'],
  ['pecen-hov', 'Hovädzia a teľacia pečeň', 'pecen|hovadzie maso|maso', 'kg', '(hovadz|telac)\\w* pec(en\\b|ien)', 'pasteta|natierk', 'hovadzia telacia pecen pecienka'],
  ['pecen-kacica', 'Kačacia a husacia pečeň', 'pecen|hydina', 'kg', '(kacac|husac)\\w* pec(en\\b|ien)|foie gras', 'pasteta|natierk', 'kacacia husacia pecen pecienka'],
  ['kura-zmes', 'Kuracia polievková zmes', 'kuracie maso|maso', 'kg', 'kurac\\w*( \\w+)? (polievkov\\w* zmes|chrbt|skelet)|polievkov\\w* zmes.*kurac', '', 'polievkova zmes skelety kosti na vyvar'],
  ['kura-prsia', 'Kuracie prsia', 'kuracie maso|maso', 'kg', 'kurac\\w*( \\w+){0,2} (rezn|prs|file\\b|platk)|(rezn|prs)\\w* (z )?kurac|kura\\.? prsia|farmarsk\\w* rezne|\\brezne kurac|kurac\\w* rezne', UPRAVENE + '|steh|mlet', 'kuracie prsia prsne rezne kuraci rezen'],
  ['kura-cele', 'Celé kurča', 'kuracie maso|maso', 'kg', '\\bkurca\\b|kura cele', 'pecen|grilovan|stvrt|udene|pasteta|natierk|prichut|chips', 'kurca cele kura na pecenie'],
  ['morka-prsia', 'Morčacie prsia', 'morcacie maso|maso|hydina', 'kg', 'morcac\\w*( \\w+){0,2} (prs|rezn|file\\b)|(prs|rezn)\\w* (z )?mor[ck]', UPRAVENE + '|steh', 'morcacie prsia rezne morka morcacina'],
  ['morka-stehna', 'Morčacie stehná', 'morcacie maso|maso|hydina', 'kg', 'morcac\\w*( \\w+){0,2} (steh|palick)', UPRAVENE, 'morcacie stehna stehno horne dolne morka'],
  ['morka', 'Morčacie krídla, krky a iné', 'morcacie maso|maso|hydina', 'kg', 'morcac\\w*( \\w+){0,2} (maso|krk|kridl|gulas)|\\bmorka\\b', UPRAVENE + '|konzerv|mlet', 'morcacie kridla krky morka morcacina'],
  ['kacica', 'Kačica a hus', 'maso|hydina', 'kg', '\\bkacic|kacac|\\bhus\\b|husac', 'pasteta|natierk|mast|pecen|pecien', 'kacica kacacie husacie hus'],
  // --- bravcove, hovadzie ---
  ['mlete-morka', 'Mleté morčacie', 'mlete maso|morcacie maso|maso|hydina', 'kg', 'mlet\\w*( \\w+){0,3} morcac|morcac\\w*( \\w+){0,3} mlet', 'konzerv|burger', 'mlete morcacie maso morka'],
  ['mlete-kura', 'Mleté kuracie', 'mlete maso|kuracie maso|maso|hydina', 'kg', 'mlet\\w*( \\w+){0,3} kurac|kurac\\w*( \\w+){0,3} mlet', 'konzerv|burger', 'mlete kuracie maso'],
  ['mlete-hov', 'Mleté hovädzie', 'mlete maso|hovadzie maso|maso', 'kg', 'mlet\\w*( \\w+){0,4} hovadz|hovadz\\w*( \\w+){0,3} mlet', 'konzerv|paprik|kav|bravc|burger', 'mlete hovadzie maso faszirka'],
  ['mlete', 'Mleté bravčové a miešané', 'mlete maso|bravcove maso|maso', 'kg', 'mlet\\w* .*(maso|masa)|(maso|masa|pripravok)( \\w+){0,4} mlet|masov\\w* pripravok|mlete bravcov', 'konzerv|paprik|kav|morcac|kurac', 'mlete bravcove maso mix miesane faszirka'],
  ['brav-krkovicka', 'Bravčová krkovička', 'bravcove maso|maso', 'kg', '(bravc\\w*( \\w+){0,3} )?krkovic', 'sedliack|moravsk|vitana|mecom|mlet|\\bud\\.|' + 'uden|' + UPRAVENE.replace('pecene|pecena|peceny|', '') + '|hovadz', 'bravcova krkovicka krkovica'],
  ['brav-kare', 'Bravčové karé', 'bravcove maso|maso', 'kg', '\\bkare\\b', 'masite kosti|na polievk|mlet|kladnian|' + 'uden|jahnac|telac|' + UPRAVENE, 'bravcove kare rezne kotleta'],
  ['brav-plece', 'Bravčové plece', 'bravcove maso|maso', 'kg', 'bravc\\w*( \\w+){0,3} (plec|pliecko)|plec\\w* bravc', 'uden|rolovan|' + UPRAVENE, 'bravcove plece pliecko'],
  ['brav-stehno', 'Bravčové stehno', 'bravcove maso|maso', 'kg', 'bravc\\w*( \\w+){0,3} steh|steh\\w* bravc', 'uden|' + UPRAVENE, 'bravcove stehno'],
  ['brav-bok', 'Bravčový bok', 'bravcove maso|maso', 'kg', 'bravc\\w*( \\w+){0,3} bo[kc]|\\bbok\\b.*kos', 'uden|' + UPRAVENE, 'bravcovy bok bocik'],
  ['brav-panenka', 'Bravčová panenka', 'bravcove maso|maso', 'kg', 'panenk|bravc\\w* (sviecko|filet)', 'uden|hovadz|' + UPRAVENE, 'bravcova panenka sviecková'],
  ['brav-rebra', 'Bravčové rebrá a koleno', 'bravcove maso|maso', 'kg', 'bravc\\w*( \\w+){0,3} (rebr|kolen)', 'mecom|uden|' + 'hovadz', 'bravcove rebra rebierka koleno'],
  ['brav-ine', 'Bravčové nožičky, srdce a iné', 'bravcove maso|maso', 'kg', 'bravc\\w* (nozick|srdc|jazyk|ladvin|usk)|masite kosti', 'uden|konzerv', 'bravcove nozicky srdce jazyk ladvinky'],
  ['ine-maso', 'Králik, jahňacina, teľacina', 'maso', 'kg', '\\bkralik|jahnac\\w* (steh|plec|kare|kotlet|maso)|telac\\w* (steh|plec|kare|rezn|maso)', 'pasteta|natierk|krmiv|konzerv|cokol', 'kralik jahnacie telacie maso'],
  ['hovadzie', 'Hovädzie mäso', 'hovadzie maso|maso', 'kg', 'hovadz\\w*( \\w+){0,3} (plec|zadn|krk|steh|rebr|rosten|gulas|svieck|maso|predn|kocky|glejovk|falosn|orech|steak)|hovadzina', 'gyoza|tatarsk|biftek|' + 'vyvar|bujon|' + UPRAVENE, 'hovadzie zadne plece krk stehno rebro rostenka svieckova'],
  // --- ryby ---
  ['losos', 'Losos', 'ryby', 'kg', 'losos', 'pstruh|' + 'uden|natierk|pena|pasta|olivy|salat|krem|rolk|sushi|nepravy|drten|kapsick', 'filet z lososa'],
  ['losos-udeny', 'Údený losos', 'ryby', 'kg', 'uden\\w*( \\w+)? losos|losos\\w*( \\w+)? uden', 'natierk|salat', 'udeny losos platky'],
  ['kapor', 'Kapor', 'ryby', 'kg', '\\bkapor|kapr', '', 'kapor podkovicky'],
  ['tuniak', 'Tuniak v konzerve', 'ryby|konzervy', 'kg', 'tuniak', 'salat|natierk|kapsick|steak', 'tuniak konzerva vo vlastnej stave'],
  ['ryby', 'Rybie filé a iné ryby', 'ryby', 'kg', 'aljas|tresk\\w* tmav|\\bfile\\b|pstruh|makrel|hejk|pangas|sumcek|zubac|rybie prsty|sardink|krevet', 'uden|salat|majonez|natierk|kurac', 'rybie file treska pstruh rybie prsty sardinky krevety'],
  // --- udeniny ---
  ['sunka', 'Šunka', 'udeniny', 'kg', 'sunk', 'pena|natierk|pizza|bageta|sendvic|fliacky|krem|rozok|chips|pagac', 'sunka bravcova kuracia morcacia dusena'],
  ['salama', 'Saláma', 'udeniny', 'kg', 'salam|nitran|malokarpat|mortadel|gothaj', 'salat|' + 'pizza|syr\\b|salamov\\w* syr|natierk|muc', 'salama nitran malokarpatska vysocina'],
  ['parky', 'Párky', 'udeniny', 'kg', '\\bpark(y|ov)|spekack|viedensk', 'rozok|cesto|v ceste|hot dog|natierk', 'parky spekacky'],
  ['klobasa', 'Klobása', 'udeniny', 'kg', 'klobas|cabajk', 'natierk|pizza|polievk', 'klobasa klobasy cabajska'],
  ['slanina', 'Slanina', 'udeniny', 'kg', 'slanin|\\bbacon', 'chips|natierk|prichut|krkovic', 'slanina bacon anglicka'],
  // --- mliecne ---
  ['maslo', 'Maslo', 'mliecne vyrobky', 'kg', '\\bmasl[oa]\\b', 'altern|rama |' + 'arasid|orech|telov|sprch|mydlo|bambuck|kakaov|croissant|' + SLADKE + '|prichut|bagetk|bageta|cesnakov|bylink|rastlin|ghee|kare|pecivo|rozok|lahodk|na masle', 'maslo 82%'],
  ['mlieko', 'Mlieko', 'mliecne vyrobky', 'l', '\\bmlieko\\b', 'nivea|zakys|zahust|salko|acidko|toffee|penen|' + 'kondenz|susen|kokos|sojov|ovsen|mandl|ryzov|telov|cisti|' + SLADKE + '|kakao|jahod|banan|vanilk|kyslomliec|acidofil|bezlakt|laktofree|pletov|sprch|opalov|cappuc|latte|v prasku|dojcen', 'mlieko trvanlive cerstve polotucne plnotucne'],
  ['mlieko-bezlakt', 'Bezlaktózové mlieko', 'mliecne vyrobky|bezlaktozove', 'l', '(bezlakt|laktofree|bez laktozy).*mlieko|mlieko.*(bezlakt|laktofree|bez laktozy)', SLADKE, 'bezlaktozove mlieko laktofree'],
  ['mlieko-rastlinne', 'Rastlinné mlieko', 'rastlinne', 'l', '(ovsen|sojov|mandlov|ryzov|kokosov)\\w*( \\w+)? (napoj|mliek|drink)|napoj\\w* (ovsen|sojov|mandl|ryz|kokos)', 'konzerv|varenie', 'ovsene sojove mandlove kokosove mlieko napoj'],
  ['vajcia', 'Vajcia', 'mliecne vyrobky', 'ks', '\\bvajcia\\b|\\bvajec\\b', 'kinder|cokolad|cestovin|natierk|liker|salat|prepelic|majonez|dekor|farb', 'vajcia vajicka slepacie podstielkove volny vybeh vajce'],
  ['smotana-kysla', 'Kyslá smotana', 'smotana|mliecne vyrobky', 'kg', 'kysl\\w*( \\w+)? smotan|smotan\\w*( \\w+){0,3} kysl|creme fraiche|pochutkov\\w* smotan', 'prichut|chips|jogurt', 'kysla smotana pochutkova'],
  ['smotana-slahanie', 'Smotana na šľahanie a varenie', 'smotana|mliecne vyrobky', 'l', 'smotan\\w*( \\w+){0,4} (slahan|varen)|slahack', 'v spreji|sprej|prichut|rastlin', 'smotana na slahanie na varenie slahacka'],
  ['tvaroh', 'Tvaroh', 'mliecne vyrobky', 'kg', '\\btvaroh', 'ochuten|tastick|krem|dezert|lipanek|pribin|smotanov|tvarohov|' + 'kolac|strudl|tasticky|pirohy|babovk|termix|pena|rezy|satocky', 'tvaroh jemny hrudkovity'],
  ['jogurt-biely', 'Biely jogurt', 'jogurt|mliecne vyrobky', 'kg', '(biel\\w*( \\w+)? jogurt|jogurt\\w*( \\w+){0,4} biel|greck\\w*( \\w+)? jogurt|jogurt grecky)', 'cokolad|dresing|prichut|jahod|cucor|malin', 'biely jogurt grecky'],
  ['jogurt', 'Ochutený jogurt', 'jogurt|mliecne vyrobky', 'kg', 'jogurt|activia|jogobel', 'cokolad|dresing|chips|tycin|musli', 'jogurt ovocny smotanovy'],
  ['acidko', 'Acidko, kefír', 'mliecne vyrobky', 'l', 'acidko|kefir|acidofil|\\bcmar|zakvas|kyslomliec|zincic', '', 'acidko kefir zakvas cmar'],
  ['eidam', 'Eidam', 'syr|mliecne vyrobky', 'kg', 'eidam|\\bedam', 'prichut|obalovan|toast|sendvic', 'eidam tehla platky'],
  ['gouda', 'Gouda, ementál, tvrdé syry', 'syr|mliecne vyrobky', 'kg', 'gouda|ementa|cheddar|maasdam|parmez|gran moravia|grana padano|parmigiano|tekovsk\\w*( \\w+)? syr|leerdam|parmsk', 'mccain|tycin|' + 'chips|tavn|krem|natierk', 'gouda emental cheddar parmezan tvrdy syr'],
  ['mozzarella', 'Mozzarella', 'syr|mliecne vyrobky', 'kg', 'mozzarel|mozarel', 'pizza|tycin|obalov|sendvic', 'mozzarella mozarela'],
  ['hermelin', 'Hermelín, camembert', 'syr|mliecne vyrobky', 'kg', 'hermelin|camembert|encian|\\bbrie\\b|niva\\b|plesnov', 'natierk|krem', 'hermelin encian camembert brie niva plesnovy syr'],
  ['parenica', 'Parenica, korbáčiky, oštiepok', 'syr|mliecne vyrobky', 'kg', 'parenic|korbacik|ostiep|\\bnite\\b', '', 'parenica korbaciky ostiepok nite'],
  ['bryndza', 'Bryndza', 'syr|mliecne vyrobky', 'kg', 'bryndz', 'halusk|pirohy|natierk', 'bryndza'],
  ['syr-balkan', 'Balkánsky syr, feta', 'syr|mliecne vyrobky', 'kg', 'balkan|\\bfeta\\b|jadel|akawi|cottage', 'salat|dresing', 'balkansky syr feta cottage'],
  ['syr-tavny', 'Tavený a nátierkový syr', 'syr|mliecne vyrobky', 'kg', 'taven|natierkov\\w* syr|cerstv\\w* syr|philadel|lucina|karicka|vesela krava|bambino|apetito|zervé|syrokrem|smotanov\\w* syr', '', 'taveny syr lucina vesela krava natierkovy'],
  // --- pecivo ---
  ['chlieb', 'Chlieb', 'pecivo', 'kg', '\\bchlieb|\\bchleb', 'chlebic|toast|bochnik z|' + 'knacke|krehk|korenie|chrumkav|zmes|susen|hrianky|bezlep', 'chlieb psenicno razny celozrnny'],
  ['rozok', 'Rožky, žemle', 'pecivo', 'ks', '\\brozok|\\brozk|zeml|kajzerk|pletenk', 'bratisl|sunk|orech|makov|parok|parky|vanilk|susien|naplnen|syrov|nutel|cokolad', 'rozok rozky zemla kajzerka grahamovy'],
  ['bageta', 'Bageta', 'pecivo', 'kg', '\\bbaget|ciabat', 'sunk|kurac|obloz|cesnak|plnen|tuniak', 'bageta ciabatta'],
  ['toast', 'Toastový chlieb', 'pecivo', 'kg', 'toast|tousto', 'syr|toaster', 'toastovy chlieb'],
  // --- ovocie ---
  ['banany', 'Banány', 'ovocie', 'kg', '\\bbanan(y|ov)?\\b', SLADKE + '|chips|napoj|mlieko|muller|jogurt|liker|dzus|pyre|gerber|kubik|prichut|susen|ovko|protein|caj|sirup|pribin|lipan|granko|actimel|jahod|danone', 'banany'],
  ['granat', 'Granátové jablko', 'ovocie', 'ks', 'granatov\\w* jabl', 'balsam|glaze|' + 'dzus|sirup|caj|sampon', 'granatove jablko'],
  ['jablka', 'Jablká', 'ovocie', 'kg', '\\bjablk[aoá]\\b|\\bjablk\\w* (cerven|zelen|zlt|gala|evelin|golden)', SLADKE + '|dzus|napoj|pyre|gerber|kubik|prichut|susen|ovko|caj|sirup|cider|ocot|skoric|strudl|zavin|stava|mrkv|hrusk|100|sampon', 'jablka cervene zelene golden gala'],
  ['hrusky', 'Hrušky', 'ovocie', 'kg', '\\bhrusk[ay]\\b', 'polen|' + 'dzus|napoj|pyre|pivo|caj|kompot|' + SLADKE, 'hrusky'],
  ['pomarance', 'Pomaranče', 'ovocie', 'kg', '\\bpomaranc(e|ov)\\b', SLADKE + '|dzus|napoj|sirup|caj|100|prichut|stava', 'pomarance'],
  ['mandarinky', 'Mandarínky, klementínky', 'ovocie', 'kg', 'mandarin(k|c)|klementin|satsum', 'kompot|314|dzus|napoj|sirup|v slad|lucky|prichut|konzerv|' + SLADKE, 'mandarinky klementinky'],
  ['citrony', 'Citróny, limetky', 'ovocie', 'kg', '\\bcitron[y]?\\b|limetk|\\blimety\\b', SLADKE + '|dzus|napoj|sirup|caj|pivo|radler|prichut|stava|cisti|mineral|voda|limonad|prostried|tuniak|zazvor', 'citrony limetky limetka'],
  ['hrozno', 'Hrozno', 'ovocie', 'kg', '\\bhrozno', 'dzus|napoj|cukrik', 'hrozno biele cervene stolove'],
  ['avokado', 'Avokádo', 'ovocie|zelenina', 'ks', 'avokad', 'olej|natierk|guacam|sampon|maska|krem', 'avokado'],
  ['kivi', 'Kivi', 'ovocie', 'ks', '\\bkivi|\\bkiwi', 'napoj|dzus|sirup|jogurt|prichut|smoothie', 'kivi kiwi'],
  ['ananas', 'Ananás', 'ovocie', 'ks', '\\bananas', 'v cokol|' + 'kompot|dzus|napoj|konzerv|susen|platky v|v slad|prichut|jogurt|kusky', 'ananas'],
  ['mango', 'Mango', 'ovocie', 'ks', '\\bmango\\b', 'platky|seeberger|kocky|' + 'dzus|napoj|caj|susen|sirup|jogurt|prichut|lassi|chutney|smoothie|pyre|sorbet|maracuj|mrazen', 'mango'],
  ['kaki', 'Hurmikaki (kaki)', 'ovocie', 'ks', 'hurmi|\\bkaki\\b|sharon', '', 'kaki hurmikaki sharon'],
  ['grapefruit', 'Grapefruit, pomelo', 'ovocie', 'kg', 'grapef|grep\\b|pomelo', 'dzus|napoj|radler|sirup|caj', 'grapefruit grep pomelo'],
  ['jahody', 'Jahody', 'ovocie', 'kg', '^(\\W*|cerstve |tesco )jahody', 'cokolad|' + 'mrazen|dzem|kompot|jogurt|susen', 'jahody'],
  ['bobulove', 'Čučoriedky, maliny', 'ovocie', 'kg', '^\\W*(tesco |cerstve )?(cucoriedk|malin(y|a)\\b|cernic|ribezl)', 'dzem|kompot|jogurt|sirup|caj|susen|napoj', 'cucoriedky maliny cernice lesne ovocie'],
  // --- zelenina ---
  ['zemiaky', 'Zemiaky', 'zelenina', 'kg', '\\bzemiak(y|ov)?\\b', 'chips|lupien|hranol|kasa|kase|salat|placky|krokety|skrob|cesto|lokse|pyre|knedl|krajan|americk', 'zemiaky neskore varny typ'],
  ['cibula', 'Cibuľa', 'zelenina', 'kg', '\\bcibul(a|e|ka)\\b|salotk', 'smazen|prazen|chips|kruzk|prichut|granulov|susen|zvazok|jarn|lahodkov|nakladan|cesnak', 'cibula zlta biela cervena salotka'],
  ['cibula-jarna', 'Jarná cibuľka, pór', 'zelenina', 'ks', '(jarn|lahodkov)\\w* cibul|cibulk|\\bpor\\b', 'prichut|chips|kruzk|smotan|natierk', 'jarna cibulka por'],
  ['cesnak', 'Cesnak', 'zelenina', 'kg', '^\\W*(chute slovenska )?cesnak\\b', 'granulov|susen|pasta|medved', 'cesnak'],
  ['mrkva', 'Mrkva', 'zelenina', 'kg', '\\bmrkva\\b', 'dzus|napoj|pyre|gerber|kubik|salat|hrasok|konzerv|sterilizov|ovko|jablko', 'mrkva karotka'],
  ['petrzlen', 'Petržlen', 'zelenina', 'kg', '\\bpetrzlen', 'susen|drven', 'petrzlen korenovy vnat'],
  ['zeler', 'Zeler', 'zelenina', 'kg', '\\bzeler', 'susen|salat|sol', 'zeler bulvovy stopkovy'],
  ['paradajky', 'Paradajky', 'zelenina', 'kg', '\\bparadajk(y|a)\\b|\\brajciak(y)?\\b|cherry par', 'drven|cirio|mutti|rizoto|passata|' + 'susen|lupan|krajan|konzerv|pretlak|omack|kecup|pasta|polievk|chips|v olej', 'paradajky rajciny rajciaky cherry strapcove kokteilove'],
  ['uhorky-nakladane', 'Nakladané uhorky', 'konzervy', 'kg', 'uhork\\w*( \\w+){0,3} (sterilizov|nakladan|kysl|7|9|korenis|670|640|550)|(sterilizovan|nakladan|kysl|znojem)\\w*( \\w+)? uhork|kvasak|(giana|efko|hame|znojm|natur farm)\\w* uhork|uhork\\w* delikat', '', 'kysle sterilizovane nakladane uhorky'],
  ['uhorka', 'Uhorka šalátová', 'zelenina', 'ks', '\\buhork(a|y)\\b', 'giana|efko|delikat|' + 'steriliz|naklad|kysl|znojem', 'uhorka salatova'],
  ['paprika', 'Paprika', 'zelenina', 'kg', '\\bpaprika\\b|\\bkapia\\b', 'mlet|sladka 5|udena|steriliz|naklad|korenie|chips|paliv|lahodkova', 'paprika kapia zelena cervena zlta'],
  ['kapusta-kysla', 'Kyslá kapusta', 'zelenina|konzervy', 'kg', '(kysl|kvasen)\\w*( \\w+)? kapust|kapust\\w* (kysl|kvas)', 'polievk', 'kysla kvasena kapusta'],
  ['kapusta', 'Kapusta', 'zelenina', 'kg', '\\bkapusta\\b|\\bkel\\b', 'kysl|kvas|salat|polievk|pagac', 'kapusta biela cervena cinska kel'],
  ['repa', 'Cvikla, červená repa', 'zelenina', 'kg', '\\bcvikl[ay]\\b|cerven\\w* rep[ay]\\b|\\brepa cerven', 'steriliz|salat|dzus|stava|prask|chips|konzerv|koren', 'cvikla cervena repa'],
  ['salat', 'Šalát (listový)', 'zelenina', 'ks', '(ladov|hlavkov|rimsk|listov)\\w* salat|salat\\w* (ladov|hlavkov|rimsk|listov)|rukola|polnicek|baby spenat|little gem', '', 'ladovy salat hlavkovy rukola polnicek'],
  ['brokolica', 'Brokolica, karfiol', 'zelenina', 'ks', '\\bbrokolic|\\bkarfiol', 'mrazen|polievk|krem|pyre', 'brokolica karfiol'],
  ['huby', 'Šampiňóny', 'zelenina', 'kg', 'sampinon|hliv', 'steriliz|konzerv|polievk|omack|krem', 'sampinony huby hliva'],
  ['cuketa', 'Cuketa, baklažán', 'zelenina', 'kg', '\\bcuket|baklazan', 'chips|natierk', 'cuketa baklazan'],
  // --- trvanlive ---
  ['bezlepkove', 'Bezlepkové potraviny', 'bezlepkove', 'kg', 'bezlepk|gluten free|bez lepku', '', 'bezlepkovy chlieb cestoviny muka vlocky'],
  ['muka', 'Múka', 'trvanlive', 'kg', '\\bmuka\\b', 'kukuric', 'muka hladka polohruba hruba'],
  ['cukor-praskovy', 'Práškový cukor', 'trvanlive', 'kg', '(cukor\\w*( \\w+){0,2} prask|praskov\\w* cukor)', '', 'praskovy cukor'],
  ['cukor', 'Cukor kryštálový', 'trvanlive', 'kg', '\\bcukor\\b', 'vanil|trstin|hned|kokos|skoric|zelir|bez cukru|hrozn|kockov', 'cukor krystalovy biely'],
  ['ryza', 'Ryža', 'trvanlive', 'kg', '\\bryza\\b', 'slovensk\\w* ryza|slov\\.? ?ryza|cestovin|zeleninov|ovko|salat|mliecn|chlebick|napoj|burizon|dezert|rizoto', 'ryza gulatozrnna dlhozrnna basmati jasminova'],
  ['cestoviny', 'Cestoviny', 'trvanlive', 'kg', 'cestovin|spaget|kolienk|nitovk|penne|fusilli|vretien|tagliatel|farfalle|lasagn|slovenska ryza|fliacky|tarhon', 'omack|polievk|salat|hotov|bolon.*jedlo|syrov\\w* omac|zmes', 'cestoviny spagety kolienka penne nitovky vretena'],
  ['olej-olivovy', 'Olivový olej', 'olej|trvanlive', 'l', 'olivov\\w*( \\w+)? olej|olej\\w*( \\w+)? olivov|extra virgin|pomace', 'tuniak|sardin|v olivovom|natierk', 'olivovy olej'],
  ['olej-repkovy', 'Repkový olej', 'olej|trvanlive', 'l', 'repkov\\w*( \\w+)? olej|olej\\w*( \\w+)? repkov|raciol', 'majonez', 'repkovy olej raciol'],
  ['olej', 'Slnečnicový olej', 'olej|trvanlive', 'l', 'slnecnic\\w*( \\w+)? olej|olej\\w*( \\w+)? slnecn|\\bolej\\b|fritol|heliol|vegetol', 'hluzov|cesnakov|arganov|' + 'tuniak|sardin|v oleji|v slnec|motor|telov|vlas|sprch|kokos|tekvic|lanov|sezam|konop|tresci|susene|paradaj|makrel|sled', 'slnecnicovy olej na vyprazanie fritovaci'],
  ['strukoviny', 'Šošovica, fazuľa, cícer', 'strukoviny|trvanlive', 'kg', 'sosovic|\\bfazul|\\bcicer|\\bhrach\\b', 'gasparik|uden|bonduelle|heinz|' + 'polievk|salat|natierk|chips|chrumk|lusk|zelen\\w* fazul|jedlo|v parad|hrach zelen', 'sosovica fazula cicer hrach'],
  ['vlocky', 'Ovsené vločky', 'trvanlive', 'kg', 'ovsen\\w* vlock|vlock\\w*( \\w+)? ovsen', 'kasa|susien|tycin', 'ovsene vlocky jemne'],
  ['med', 'Med', 'trvanlive', 'kg', '\\bmed\\b', 'medovn|caj|gel|cukrik|sampon|horcic|liker|medov|' + SLADKE, 'med kvetovy'],
  ['kecup', 'Kečup', 'omacky', 'kg', 'kecup', 'chips|prichut', 'kecup jemny ostry'],
  ['majoneza', 'Majonéza, tatárska omáčka', 'omacky', 'kg', 'majonez|tatarsk', 'biftek|' + 'tresk|salat|chips|v majonez', 'majoneza tatarska omacka'],
  ['horcica', 'Horčica', 'omacky', 'kg', 'horcic', 'semien|chips', 'horcica'],
  ['orechy', 'Orechy', 'orechy', 'kg', 'orech(y|ov)|\\bkesu\\b|mandle|arasid(y|ov)\\b|pistaci|lieskov', 'rozk|profiter|zavin|\\bobl|tyc|drink|milch|\\bdeli\\b|\\blina\\b|cok|cokol|v mede|a mede|karam|wasabi|paprik|koren|skoric|cukr|lindt|orion|emco|manner|rodinne|protein|natierk|krem|tort|bratisl|' + SLADKE + '|maslo|napoj|kolac|rozok|liker|mliek|pena|sprch', 'orechy kesu mandle arasidy pistacie vlasske'],
  // --- kava, sladkosti, napoje ---
  ['kava-instant', 'Instantná káva', 'kava', 'kg', '(instant|rozpust)\\w*( \\w+)? kav|kav\\w*( \\w+){0,3} (instant|rozpust)|nescafe|3v1|2v1|davidoff|velvet', 'dolce gusto|nespresso|' + 'ladov|kapsul|zrnk', 'instantna kava rozpustna nescafe'],
  ['kava', 'Káva zrnková, mletá', 'kava', 'kg', '\\bkava\\b|zrnkov\\w* kav|mlet\\w* kav|tchibo|jacobs|lavazza|eduscho|popradsk\\w*( \\w+)? (kava|extra)|segafredo', 'ladov|kapsul|instant|caj|liker|cappuc|latte|smotan|kavovar|bielidlo', 'kava zrnkova mleta'],
  ['kava-kapsuly', 'Kávové kapsuly', 'kava', 'ks', 'kapsul|dolce gusto|nespresso|tassimo', 'prac|umyv|vitamin|gerber|tablet|gel', 'kapsuly dolce gusto nespresso tassimo'],
  ['caj', 'Čaj', 'caj', 'ks', '\\bcaj\\b|\\bcaje\\b', 'ladov|ice tea|lipton caj$|maslo|cajov|susienk', 'caj zeleny cierny ovocny'],
  ['cokolada', 'Čokoláda', 'sladkosti', 'kg', '\\bcokolad(a|y)\\b|\\bmilka\\b|lindt|ritter sport|studentsk\\w* pecat', 'napoj|zmrzlin|puding|keks|oplatk|susien|horuca|kakao|salonk|tycin|krem|dezert|mlieko|rezy|jogurt', 'cokolada mliecna horka milka'],
  ['zmrzlina', 'Zmrzlina', 'sladkosti|mrazene', 'l', 'zmrzlin|nanuk|magnum|algida|carte dor', 'poleva|kornut', 'zmrzlina nanuk'],
  ['chipsy', 'Chipsy, slané', 'slane', 'kg', 'chips|lupien|\\blays\\b|pringles|slovakia chips|krekr|tycink\\w* slan|slan\\w* tycin|chrumk|popcorn|pom bar|\\bcanto', 'bananov', 'chipsy zemiakove lupienky slane tycinky chrumky popcorn'],
  ['keksy', 'Keksy, oplátky', 'sladkosti', 'kg', 'keks|oplatk|horalk|susienk|\\bmila\\b|kavenk|lina\\b|sedita|opavia|piskot|napolit|biskup', 'zmrzlin', 'keksy oplatky horalky susienky mila kavenky'],
  ['voda', 'Minerálna voda', 'napoje', 'l', 'mineral\\w*( \\w+){0,2} vod|\\bvoda\\b|\\bbudis\\b|rajec|magnesia|mattoni|baldovsk|dobra voda|lucka', 'toalet|micelar|ustna|kolinsk|parfum|destil|tonik|holen|pletov|kvet', 'mineralna voda perliva neperliva dojcenska pramenita'],
  ['kola', 'Kola a limonády', 'napoje', 'l', 'coca ?cola|pepsi|kofola|fanta|sprite|mirinda|7up|vinea|limonad|royal crown|tonic|schweppes|kinley', 'pivo|radler|zmrzlin|cukrik', 'cola coca cola pepsi kofola fanta sprite limonada vinea'],
  ['dzus', 'Džús', 'napoje', 'l', 'dzus|happy day|cappy|\\brelax\\b|\\brio\\b|hello|\\btoma\\b|100% (pomaranc|jablk|multi)|ovocn\\w* stav|nektar', 'mare|kapsick|sirup|' + 'sprch|gel', 'dzus pomarancovy jablkovy 100% stava'],
  ['pivo', 'Nealko pivo', 'napoje', 'l', '\\bpiv[oa]\\b|radler|pilsner|zlaty bazant|saris|corgon|gambrinus|kozel|staropram|budvar|birell|krusovic|steiger|smadny mnich|bernard|heineken|urpiner|corona', 'pohar|sampon|sud chladi|syr|natierk', 'pivo pilsner bazant saris corgon radler'],
  ['sekt', 'Sekt, prosecco', 'alkohol', 'l', 'prosecco|\\bsekt|hubert|sumiv\\w* vin|frizzante|bohemia sekt|martini asti|champagn|cava\\b', 'vianocn|' + 'cukrik|salonk|detsk', 'sekt prosecco hubert sampanske'],
  ['vino', 'Víno', 'alkohol', 'l', '\\bvin(o|a)\\b|frankovk|tramin|chardonnay|sauvignon|rizling|veltlin|merlot|cabernet|muskat|pinot|svatovavrin|\\brose\\b', 'varen|' + 'ocot|varene korenie|pohar|vinea|sumiv|sekt', 'vino biele cervene ruzove'],
  ['tvrdy', 'Tvrdý alkohol', 'alkohol', 'l', 'vodka|\\brum\\b|whisk|borovick|becherov|liker|slivovic|hruskovic|tequil|\\bgin\\b|\\bfernet|demanov|jagermeist|jameson|absolut|finland|captain morgan|brandy|konak|tatransk\\w* caj|amundsen|metaxa|baileys|tuzemak', 'cukrik|cokolad|pralin|aroma|croissant|napln', 'vodka rum whisky borovicka liker gin'],
  // --- mrazene, domacnost ---
  ['hranolky', 'Hranolky, krokety', 'mrazene', 'kg', 'hranol|kroket|americk\\w* zemiak', '', 'hranolky krokety'],
  ['pizza', 'Pizza', 'mrazene', 'kg', '\\bpizz', 'cesto|korenie|omack|syr|zmes|muka|rohlik|chips', 'pizza mrazena'],
  ['toaletak', 'Toaletný papier', 'domacnost', 'ks', 'toaletn\\w* papier|papier\\w* toalet', 'vlhc', 'toaletny papier'],
  ['pranie', 'Prací prostriedok', 'domacnost', 'ks', 'pracie|praci (gel|pras|prost)|\\bpersil|\\bariel|\\bperwoll|\\btide\\b|\\bbonux|\\bsavex', '', 'praci prasok gel kapsuly pranie persil ariel'],
  ['avivaz', 'Aviváž', 'domacnost', 'l', 'avivaz|\\blenor|\\bsilan|coccolino', '', 'avivaz lenor silan'],
];
const re = s => s ? new RegExp(s) : null;
export const DRUHY = D.map(([id, nazov, sk, jednotka, ano, nie, slova]) => ({ id, nazov, skupiny: sk.split('|'), jednotka, ano: re(ano), nie: re(/^(ovocie|zelenina)/.test(sk) && id !== 'kapusta-kysla' ? [nie, NIE_OVOCIE].filter(Boolean).join('|') : nie), slova: norm(slova) }));
export const DRUH = Object.fromEntries(DRUHY.map(d => [d.id, d]));
export const SKUPINY = { 'kuracie maso': 'Kuracie mäso', 'morcacie maso': 'Morčacie mäso', 'mlete maso': 'Mleté mäso', pecen: 'Pečeň', 'bravcove maso': 'Bravčové mäso', 'hovadzie maso': 'Hovädzie mäso', maso: 'Mäso', hydina: 'Hydina', ryby: 'Ryby', udeniny: 'Údeniny', 'mliecne vyrobky': 'Mliečne výrobky', smotana: 'Smotana', jogurt: 'Jogurt', syr: 'Syr', pecivo: 'Pečivo', ovocie: 'Ovocie', zelenina: 'Zelenina', trvanlive: 'Trvanlivé potraviny', olej: 'Olej', strukoviny: 'Strukoviny', kava: 'Káva', sladkosti: 'Sladkosti', napoje: 'Nápoje', mrazene: 'Mrazené', omacky: 'Omáčky', domacnost: 'Domácnosť', rastlinne: 'Rastlinné výrobky', konzervy: 'Konzervy', bezlaktozove: 'Bezlaktózové' };

// Zdrave (nespracovane) potraviny: pri nich chceme aj bezne ceny mimo akcie.
const ZDRAVE_SK = new Set(['maso', 'pecen', 'hydina', 'ryby', 'ovocie', 'zelenina', 'strukoviny', 'orechy']), ZDRAVE_D = new Set(['vajcia', 'mlieko', 'maslo', 'tvaroh', 'jogurt-biely', 'ryza', 'vlocky']), NIE_ZDRAVE = new Set(['tuniak', 'losos-udeny']);
export const jeZdrave = id => !NIE_ZDRAVE.has(id) && (ZDRAVE_D.has(id) || !!DRUH[id]?.skupiny.some(s => ZDRAVE_SK.has(s)));
// Ked sledujes celu skupinu ("kuracie mäso"), najlacnejsie sa hlada bez vnutornosti a kosti na vyvar.
const VEDLAJSIE = new Set(['kura-pecen', 'kura-zmes', 'pecen-brav', 'pecen-hov', 'brav-ine']);
export const druhySkupiny = (sk, vsetky = false) => DRUHY.filter(d => d.skupiny.includes(sk) && (vsetky || sk === 'pecen' || !VEDLAJSIE.has(d.id))).map(d => d.id);

// Zaradi vyrobok do druhu. Nazov ma prednost; z podrobnosti sa berie len prvy kusok ("Juniorky" + "vajcia 10 ks").
export function zarad(nazov, detail = '') {
  const n = norm(nazov), t = norm(nazov + ' ' + String(detail).split(/[,;]/).slice(0, 2).join(' '));
  for (const x of [n, t]) for (const d of DRUHY) if (d.ano.test(x) && !(d.nie && d.nie.test(d.id === 'krmivo' ? '' : n)) && (x === n || !(d.nie && d.nie.test(t)))) return d.id;
  return null;
}

// Alkohol appka nesleduje. Nealkoholicke pivo a detske sumive ostavaju.
export const ALKOHOL = new Set(['sekt', 'vino', 'tvrdy']);
const NEALKO = /nealko|bez alkohol|alcohol free|dealko|\b0[,. ]0\b|birell|detsk\w* sumiv|slobodne pivo/, TVRDE = /\b(1[1-9]|[2-7]\d)([,. ]\d)? ?%? alk|\balk\w* (1[1-9]|[2-7]\d)|liehovin/;
const ALKO = /alkohol|\balk\b|liehovin|varene vino|vino varene|(biele|cervene|ruzove) vin|spritz|aperol|aperitiv|bacardi|jack daniel|tullamore|bumbu|zubrowk|tatratea|topolciank|moscato|chenet|vajecny sen|platonico|\bvino\b|\brum\b|\bpunc\b|medovin|\bcider\b|ballantin|johnnie|jim beam|martini|cinzano|campari|frankovk|slivovic|pilsner|urpiner|corgon|\bkozel\b|bazant|saris|budvar|heineken|gambrinus|staropram|krusovic|steiger|radler|\bpiv[oa]\b|leziak|svijan|hoegarden|sampansk|\bmoet\b|zolotoe/;
const JEDLO = /croissant|ocot|cokol|bonbon|pralin|salam|klobas|omack|syr\b|torta|zmrzlin|gulas|marinad|horcic|dzem|kolac|perni/;
export function jeAlkohol(o) {
  const n = norm(o.name), t = norm(o.name + ' ' + (o.detail || ''));
  if (JEDLO.test(n)) return ALKOHOL.has(o.d) && o.j === 'l';
  if (NEALKO.test(t) && !TVRDE.test(t) && !/\bgin\b|vodka|whisk/.test(t)) return false;
  if (o.d === 'pivo' || ALKOHOL.has(o.d)) return true;
  if (o.j === 'kg' || o.j === 'ks') return false;
  return ALKO.test(t) || (!o.d && o.j === 'l' && /\b(1[1-9]|[2-7]\d)([,.]\d)? ?%/.test((o.name + ' ' + (o.detail || ''))) && !/tuk|smot|crema|slah|slh|mliek|dzus|stav|sirup|ovoc/.test(t));
}
