// Protocole d'authenticité : tous les points de contrôle, étape par étape.
// Sources et limites : voir « reports/Authenticité des cartes Pokémon.md ». Les coefficients sont un jugement, pas une statistique.
export const TYPES = [
  ['nue', 'Carte nue', 'Le contrôle le plus complet'],
  ['scellee', 'Sous emballage', 'Promo dans son petit sachet scellé'],
  ['gradee', 'Carte gradée', 'PSA, CGC, BGS, PCA…']
];
// Score maximal possible selon ce qu'on peut réellement voir
export const MAX = { nue: 90, scellee: 75, gradee: 85 };
export const AXES = {
  carte: { A: 'Carte d\'origine', M: 'Carte non modifiée' },
  gradee: { A: 'Carte', B: 'Boîtier et étiquette', C: 'Bien la carte du certificat' } };
export const groupe = t => t === 'gradee' ? 'gradee' : 'carte';
// Ce qu'une famille complète et sans anomalie peut apporter. Les contrôles d'une même famille se ressemblent : ils ne comptent pas comme des preuves séparées.
export const FAMILLES = { identite: .4, textes: .3, dos: .4, encre: 1.2, reflets: 1.7, matiere: 1.3, origine: .4, modif: 3, etiquette: 1.3, boitier: 1.4, certificat: 2.8 };

const N = 'nue', G = 'gradee', C = 'nue scellee gradee';
// ou : types concernés, c : coefficient, g : score maximal si l'anomalie est confirmée, ess : indispensable pour conclure « vraie », si : condition
export const ETAPES = [
  { nom: 'Identité', cle: 'id', l: [
    { id: 'existe', t: 'La carte existe vraiment', ou: C, f: 'identite', c: 5, g: 5, ess: 1, com: 'Compare nom, série, numéro et langue avec la fiche officielle.', ok: 'Même illustration, même numéro, même série.', ko: 'Carte introuvable, « 2e édition », numéro qui appartient à un autre Pokémon.', piege: 'Certaines promos et cartes à erreur sont mal répertoriées.' },
    { id: 'numero', t: 'Numéro, symbole de série et rareté', ou: C, f: 'identite', c: 3, com: 'Regarde le bas de la carte.', ok: 'Les trois sont présents et vont ensemble.', ko: 'Symbole absent, mauvaise rareté, numéro d\'une autre série.', piege: 'Il existe de vraies cartes à erreur sans symbole.' },
    { id: 'bordure', t: 'Couleur de la bordure', ou: C, f: 'identite', c: 2, com: 'Hors Japon : jaune jusqu\'à Épée et Bouclier, grise depuis Écarlate et Violet (2023).', ok: 'Couleur de la bonne époque.', ko: 'Bordure jaune sur une carte récente, ou l\'inverse.', piege: 'Les cartes japonaises et les ultra rares avaient déjà des bordures grises ou blanches.' }] },
  { nom: 'Recto', cle: 'recto', l: [
    { id: 'texte', t: 'Texte exact', ou: C, f: 'textes', c: 5, g: 12, ess: 1, photo: 'recto', com: 'Relis nom, PV, attaques, description, et le petit bandeau sous l\'image des ☆ et des ex.', ok: 'Identique à la fiche officielle.', ko: 'Faute d\'orthographe, attaque d\'une autre carte, PV gonflés.', piege: 'Quelques erreurs officielles existent : vérifie sur la fiche avant de conclure.' },
    { id: 'accent', t: 'L\'accent de « Pokémon »', ou: C, f: 'textes', c: 4, g: 12, com: 'Cherche le mot partout, surtout dans la ligne de copyright en bas.', ok: 'Le « é » est toujours là.', ko: '« Pokemon » sans accent.' },
    { id: 'police', t: 'Police et espacement', ou: C, f: 'textes', c: 4, com: 'Compare la forme et l\'épaisseur des lettres avec l\'image officielle.', ok: 'Lettres identiques et régulières.', ko: 'Texte trop gros, trop gras, espaces irréguliers.', piege: 'La police change selon l\'époque : compare avec la même carte, pas avec une autre.' },
    { id: 'miseenpage', t: 'Mise en page superposable', ou: C, f: 'textes', c: 4, photo: 'recto', com: 'L\'appli superpose ta photo à l\'image officielle.', ok: 'Tout tombe au même endroit.', ko: 'Nom, cadre ou texte décalé par rapport au reste.', piege: 'Une carte mal centrée d\'usine est vraie : tout y est décalé ensemble.' },
    { id: 'energies', t: 'Symboles d\'énergie', ou: C, f: 'textes', c: 3, com: 'Regarde leur taille, leur dessin et leur alignement.', ok: 'Identiques à la fiche.', ko: 'Trop gros, trop petits, de travers, ou pas le bon nombre (coût de retraite, attaques).' },
    { id: 'dessin', t: 'Détails de l\'illustration', ou: C, f: 'textes', c: 3, com: 'Cherche les traits fins : yeux, ombres, contours.', ok: 'Tous les détails sont nets.', ko: 'Traits manquants, image floue ou recadrée.' },
    { id: 'copyright', t: 'Ligne de copyright', ou: C, f: 'textes', c: 3, com: 'Tout en bas, en très petit.', ok: 'Nette, année qui correspond à la série.', ko: 'Floue, absente, mauvaise année.', piege: 'La présence ou l\'absence du mot « Nintendo » ne prouve rien à elle seule.' },
    { id: 'couleurs', t: 'Couleurs du recto', ou: C, f: 'textes', c: 1, com: 'Compare avec une vraie carte sous la même lumière.', ok: 'Proches.', ko: 'Délavées ou trop vives.', piege: 'Indice faible : les tirages et l\'éclairage changent les couleurs.' }] },
  { nom: 'Dos', cle: 'dos', l: [
    { id: 'verso', t: 'Le bon dos pour la langue', ou: C, f: 'dos', c: 5, g: 8, com: 'Les cartes françaises ont le dos international avec « Pokémon » et la Poké Ball. Les japonaises en ont un autre.', ok: 'Dos de la bonne langue.', ko: 'Dos japonais sur une carte française, ou l\'inverse.', piege: 'Quelques promos japonaises ont le dos international.' },
    { id: 'dosforme', t: 'Dessin et netteté du dos', ou: C, f: 'dos', c: 4, ess: 1, photo: 'dos', com: 'Compare avec le dos d\'une vraie carte : lettres, Poké Ball, tourbillon.', ok: 'Mêmes formes, bords nets.', ko: 'Flou, dessin décalé, Poké Ball déformée.', piege: 'Un dos mal centré peut être vrai.' },
    { id: 'dosp', t: 'Motif dans le « P » de Pokémon', ou: N, f: 'dos', c: 3, si: x => x.ancienne, com: 'À la loupe, dans le jaune du P.', ok: 'Fin motif noir et jaune.', ko: 'Jaune uni ou points de couleur.', piege: 'Prouvé sur les cartes d\'avant 2003 seulement.' },
    { id: 'dosbleu', t: 'Couleurs du dos', ou: N, f: 'dos', c: 3, gd: 40, com: 'Le bleu du bord et le rouge de la Poké Ball, corrigés de la lumière grâce au gris de la boule.', ok: 'Comme sur les vrais dos.', ko: 'Bleu trop vif, rouge trop pur.', piege: 'Une lampe très colorée peut fausser la mesure.' },
    { id: 'dosbrille', t: 'Le dos ne doit pas miroiter', ou: N, f: 'dos', c: 3, com: 'Incline le dos sous une lampe.', ok: 'Léger satiné.', ko: 'Dos métallisé ou arc-en-ciel.' }] },
  { nom: 'Impression à la loupe', cle: 'loupe', l: [
    { id: 'noir', t: 'Le noir des textes est plein', ou: C, f: 'encre', c: 5, g: 10, photo: 'macrotexte', com: 'Zoome sur un petit texte noir, au plus près.', ok: 'Noir uni, bords nets.', ko: 'Lettres faites de points de couleur, bords baveux.', piege: 'Une photo floue ne prouve rien : reprends-la. De rares cartes à erreur manquent d\'une couche d\'encre.' },
    { id: 'bord', t: 'Bordure jaune et bleue sans points', ou: N, f: 'encre', c: 5, g: 10, photo: 'macrobord', si: x => x.ancienne, com: 'Zoome sur la bordure, recto et dos.', ok: 'Couleur parfaitement unie.', ko: 'Petits points de couleur en rosette.', piege: 'Règle prouvée sur les cartes d\'avant 2003. Ne l\'applique pas aux récentes.' },
    { id: 'blanc', t: 'Zones blanches sans points', ou: N, f: 'encre', c: 3, com: 'Zoome sur une zone blanche.', ok: 'Blanc propre.', ko: 'Points de couleur dans le blanc.' },
    { id: 'rosette', t: 'Trame de l\'illustration', ou: N, f: 'encre', c: 2, com: 'Zoome sur le dessin.', ok: 'Points disposés en petites fleurs régulières.', ko: 'Points au hasard, ou lignes : imprimante de bureau.', piege: 'Une belle rosette ne prouve pas que la carte est vraie : des faux sont aussi imprimés en offset.' },
    { id: 'jaunes', t: 'Points jaunes d\'imprimante', ou: N, f: 'encre', c: 3, g: 6, com: 'À la loupe, dans le blanc, sous une lumière bleue si possible.', ok: 'Aucun.', ko: 'Grille de minuscules points jaunes, code des imprimantes laser.' }] },
  { nom: 'Reflets et relief', cle: 'reflets', l: [
    { id: 'holo', t: 'Le reflet bouge avec la lumière', ou: C, f: 'reflets', c: 4, ess: 1, photo: 'video', si: x => x.brillante, com: 'Filme en inclinant sous une seule lampe.', ok: 'Le motif apparaît, disparaît et change de couleur.', ko: 'Brillance fixe et plate, ou arc-en-ciel sur toute la carte.', piege: 'Un reflet qui bouge ne suffit pas : les bons faux bougent aussi.' },
    { id: 'scintille', t: 'Le holo vit point par point', ou: C, f: 'reflets', c: 5, gd: 60, si: x => x.points, com: 'Penche la carte dans tous les sens.', ok: 'Les points s\'allument et s\'éteignent un par un.', ko: 'Arc-en-ciel lisse, points figés.', piege: 'Il faut assez de mouvement.' },
    { id: 'empreinte', t: 'Points holo différents des scans connus', ou: C, f: 'reflets', c: 4, gd: 30, si: x => x.points, com: 'Chaque vraie carte holo a ses propres points.', ok: 'Points propres à ta carte.', ko: 'Les mêmes points qu\'un scan publié en ligne.' },
    { id: 'accord', t: 'Avant et dos aussi vifs l\'un que l\'autre', ou: N, f: 'reflets', c: 2, gd: 70, com: 'Une carte vieillit des deux côtés.', ok: 'Même vivacité.', ko: 'Avant très vif, dos terni.' },
    { id: 'motif', t: 'Le bon motif holo', ou: C, f: 'reflets', c: 4, si: x => x.brillante !== false, com: x => x.motif || 'Compare le motif avec une photo de la même carte.', ok: 'Motif de la bonne époque, à la bonne taille.', ko: 'Motif d\'une autre époque, étoiles ou points trop gros.', piege: 'Les promos et les tirages japonais ont souvent un autre motif.' },
    { id: 'zone', t: 'Le brillant est au bon endroit', ou: C, f: 'reflets', c: 5, ess: 1, com: 'Holo : l\'illustration brille. Reverse : tout sauf l\'illustration. Normale : rien ne brille.', ok: 'Conforme à la version.', ko: 'Une carte commune qui brille partout.', piege: 'Les reverses de 2004 à 2007 brillent derrière le Pokémon.' },
    { id: 'relief', t: 'Relief en lumière rasante', ou: N, f: 'reflets', c: 4, si: x => x.texturee, com: 'Dans le noir, éclaire la carte presque à plat, sur le côté.', ok: 'Fines rainures qu\'on voit et qu\'on sent à l\'ongle, sans gratter.', ko: 'Surface lisse, ou texture seulement imprimée.', piege: 'De vraies cartes sont sorties d\'usine sans relief.' }] },
  { nom: 'Matière et format', cle: 'matiere', l: [
    { id: 'taille', t: 'Taille 63 × 88 mm', ou: N, f: 'matiere', c: 4, photo: 'dos', com: 'Pose la carte sur une vraie : elles doivent se recouvrir.', ok: 'Même taille, mêmes coins arrondis.', ko: 'Plus d\'un demi-millimètre d\'écart.', piege: 'Les cartes jumbo sont vraies. Une carte plus petite peut aussi être une vraie carte recoupée.' },
    { id: 'epais', t: 'Épaisseur', ou: N, f: 'matiere', c: 6, gd: 25, com: 'Tranche contre tranche avec une vraie carte.', ok: 'Même épaisseur.', ko: 'Nettement plus épaisse.', piege: 'Retire les pochettes.' },
    { id: 'couche', t: 'Pas de recto collé', ou: N, f: 'matiere', c: 5, gd: 40, com: 'Regarde la tranche de très près.', ok: 'Un seul trait sombre, au milieu.', ko: 'Couche en plus, ou trait sombre décalé.', piege: 'Une vraie carte mouillée peut aussi se décoller.' },
    { id: 'tranche', t: 'Tranche', ou: N, f: 'matiere', c: 3, photo: 'tranche', com: 'Regarde l\'épaisseur de profil, près d\'une vraie.', ok: 'Fin trait sombre au milieu, même épaisseur.', ko: 'Tranche toute blanche, deux couches, film plastique.', piege: 'L\'usure blanchit la tranche. Certains faux ont aussi un cœur sombre.' },
    { id: 'lumiere', t: 'Lumière à travers', ou: N, f: 'matiere', c: 2, photo: 'lumiere', com: 'Place une lampe derrière ta carte et une vraie, en même temps.', ok: 'Même quantité de lumière.', ko: 'La lampe traverse nettement plus.', piege: 'De vieilles cartes et des japonaises laissent passer la lumière. Beaucoup de faux récents réussissent ce test.' },
    { id: 'poids', t: 'Poids et rigidité', ou: N, f: 'matiere', c: 1, com: 'Balance au centième de gramme, contre une vraie de la même série.', ok: 'Même poids.', ko: 'Écart net, carte molle ou plastique.', piege: 'Indice faible : la plupart des faux récents ont le bon poids.' },
    { id: 'uv', t: 'Lampe UV (si tu en as une)', ou: N, f: 'matiere', c: 2, com: 'Compare avec une vraie de la même série.', ok: 'Même réaction.', ko: 'La carte s\'illumine ou paraît délavée.', piege: 'La réaction change selon les séries.' }] },
  { nom: 'Sachet', cle: 'sachet', l: [
    { id: 'sachet', t: 'Carton au dos du sachet', ou: 'scellee', f: 'origine', c: 2, com: 'Lis le carton blanc derrière la carte.', ok: 'Code-barres et mentions lisibles.', ko: 'Mentions absentes ou mal imprimées.' }] },
  { nom: 'Vraie carte modifiée', cle: 'modif', ax: 'M', l: [
    { id: 'tampon', t: 'Tampon Édition 1', ou: N, f: 'modif', c: 5, g: 15, si: x => x.ancienne, com: 'À la loupe et en lumière rasante. Sans tampon, choisis « Conforme ».', ok: 'Encre dans la carte, plate et propre.', ko: 'Encre en relief, éclaboussures, brillance différente.', piege: 'En français, un tampon fin et une ombre autour du cadre sont normaux : « tampon + ombre = faux » est faux pour tes cartes.' },
    { id: 'rogne', t: 'Bords recoupés', ou: N, f: 'modif', c: 4, g: 25, com: 'Compare la taille et les 4 coins avec une vraie.', ok: 'Bords droits, coins réguliers.', ko: 'Bord ondulé, coin plus pointu, carte plus petite.' },
    { id: 'recolle', t: 'Dos ou film recollé', ou: N, f: 'modif', c: 4, g: 10, com: 'Suis les 4 tranches de profil.', ok: 'Une seule épaisseur.', ko: 'Ligne de colle, double épaisseur, film qui se soulève.' },
    { id: 'recoloree', t: 'Encre ou vernis ajoutés', ou: N, f: 'modif', c: 3, g: 25, com: 'Incline sous la lampe, regarde les bords et les coins.', ok: 'Brillance égale partout.', ko: 'Taches mates, feutre dans les coins, copyright à moitié effacé.' }] },
  { nom: 'Certificat', cle: 'certif', ax: 'C', l: [
    { id: 'certnum', t: 'Numéro trouvé sur le site officiel', ou: G, f: 'certificat', c: 3, g: 10, ess: 1, com: 'Ouvre le site avec le bouton ci-dessous et tape le numéro toi-même.', ok: 'Numéro trouvé.', ko: 'Numéro inconnu ou annulé.', piege: 'Un numéro valide ne prouve rien : les faussaires copient de vrais numéros.' },
    { id: 'certinfo', t: 'Toutes les infos correspondent', ou: G, f: 'certificat', c: 4, g: 10, com: 'Nom, série, numéro, langue, version et note.', ok: 'Identiques.', ko: 'Une différence, même petite.' },
    { id: 'certmarques', t: 'Mêmes petits défauts que la photo officielle', ou: G, f: 'certificat', c: 5, g: 6, ess: 1, com: 'Compare points, rayures, position du motif holo.', ok: 'Les mêmes marques au même endroit.', ko: 'Marques différentes : ce n\'est pas la même carte.', piege: 'Ne confonds pas avec les rayures du boîtier. PSA n\'a pas de photo pour tous les anciens numéros.' },
    { id: 'certcentrage', t: 'Même centrage que la photo officielle', ou: G, f: 'certificat', c: 4, g: 12, com: 'Compare la largeur des 4 bordures.', ok: 'Mêmes proportions.', ko: 'Centrage différent.', piege: 'Photographie bien en face.' },
    { id: 'certdouble', t: 'Numéro vendu ailleurs', ou: G, f: 'certificat', c: 3, com: 'Cherche le numéro sur internet.', ok: 'Un seul exemplaire.', ko: 'Le même numéro chez plusieurs vendeurs.', piege: 'La même carte peut avoir été revendue.' }] },
  { nom: 'Étiquette', cle: 'etiq', ax: 'B', l: [
    { id: 'etiqcarte', t: 'L\'étiquette décrit cette carte', ou: G, f: 'etiquette', c: 4, com: 'Nom et numéro de l\'étiquette contre ceux de la carte.', ok: 'Identiques.', ko: 'Autre nom, autre numéro.' },
    { id: 'etiqtexte', t: 'Police et alignement', ou: G, f: 'etiquette', c: 3, com: 'Compare avec une étiquette de la même époque.', ok: 'Texte net, chiffres identiques.', ko: 'Chiffres d\'une autre forme, texte baveux ou de travers.' },
    { id: 'etiqholo', t: 'Hologramme', ou: G, f: 'etiquette', c: 3, com: 'Incline sous une lampe.', ok: 'Il apparaît et disparaît, avec de la profondeur.', ko: 'Autocollant plat qui brille tout le temps.', piege: 'Les copies brillent aussi : regarde le dessin.' },
    { id: 'etiqqr', t: 'QR code', ou: G, f: 'etiquette', c: 4, g: 12, photo: 'etiquette', com: 'L\'appli lit son contenu exact.', ok: 'Site officiel et même numéro.', ko: 'Autre site, autre numéro.', piege: 'Un QR code qui marche ne prouve rien : de faux boîtiers en ont un aussi. Les anciens n\'en ont pas : laisse alors sans réponse.' },
    { id: 'etiqfond', t: 'Fond et marques de sécurité', ou: G, f: 'etiquette', c: 3, com: 'À la loupe. Lampe UV si tu en as une.', ok: 'Fin motif régulier, marques UV à leur place.', ko: 'Fond vide, motif cassé.', piege: 'De fausses étiquettes réagissent aussi aux UV. Seules les étiquettes récentes ont ces marques (PSA depuis 2017).' }] },
  { nom: 'Boîtier', cle: 'boitier', ax: 'B', l: [
    { id: 'soudure', t: 'Soudure des 4 bords', ou: G, f: 'boitier', c: 5, g: 20, ess: 1, com: 'Fais le tour en lumière rasante.', ok: 'Ligne continue et régulière.', ko: 'Bords seulement emboîtés, longues traces blanches, fissures, plusieurs côtés touchés.', piege: 'Un léger blanchiment d\'usine existe : seules les traces étendues comptent.' },
    { id: 'colle', t: 'Colle, bulles, plastique fondu', ou: G, f: 'boitier', c: 5, g: 8, com: 'Zoome sur les bords et les coins.', ok: 'Aucune trace.', ko: 'Colle, fils, bulles.' },
    { id: 'levier', t: 'Traces d\'ouverture', ou: G, f: 'boitier', c: 4, com: 'Cherche des encoches ou un bord poncé.', ok: 'Bords intacts.', ko: 'Marques de tournevis, bord limé.', piege: 'Une chute laisse aussi des éclats.' },
    { id: 'moulage', t: 'Logo moulé et forme du boîtier', ou: G, f: 'boitier', c: 3, com: 'Compare avec un boîtier de la même époque.', ok: 'Relief net, carte bien maintenue.', ko: 'Logo imprimé, carte qui flotte.', piege: 'Les boîtiers PSA pèsent environ 20 % de plus depuis mai 2024.' },
    { id: 'etatnote', t: 'État crédible pour la note', ou: G, f: 'boitier', c: 3, com: 'Cherche des défauts visibles.', ok: 'L\'état va avec la note.', ko: 'Blanchiment visible sur un « 10 ».' }] },
  { nom: 'Provenance', cle: 'origine', l: [
    { id: 'prix', t: 'Prix cohérent', ou: C, f: 'origine', c: 3, com: 'Compare avec la cote.', ok: 'Proche du marché.', ko: 'Très en dessous sans raison.', piege: 'Un prix normal ne prouve rien.' },
    { id: 'vendeur', t: 'Vendeur et facture', ou: C, f: 'origine', c: 3, com: 'Demande d\'où vient l\'objet.', ok: 'Boutique, facture, avis anciens.', ko: 'Refuse de répondre, compte tout neuf, plusieurs exemplaires rares.' },
    { id: 'photofraiche', t: 'Photo fraîche du vendeur', ou: C, f: 'origine', c: 4, com: 'Demande une photo avec la date et un code écrits à la main, et une courte vidéo sans coupure.', ok: 'Il l\'envoie, et c\'est bien le même objet.', ko: 'Il refuse, ou les défauts ne sont pas au même endroit.', piege: 'Si tu as déjà la carte en main, laisse sans réponse.' }] }];

// Motif holo attendu en Occident, selon la série
export function motif(id) {
  if (/^ex15-/.test(id)) return 'Attendu : reflet uni, sans points ni cercles. Des ronds « cosmos » sur une ☆ ou une ex de cette série sont un mauvais signe.';
  if (/^(ex11|ex13)-/.test(id)) return 'Attendu : reflet uni sur les espèces delta, « cosmos » (points et cercles) sur les autres.';
  const m = [[/^(base[1235]|si1)/, 'Attendu : éclats d\'étoiles de tailles variées.'], [/^(base4|base6|gym|neo|ecard|ex|dp|pl|hgss|col|pop|lc)/, 'Attendu : « cosmos », des points et des cercles.'], [/^bw/, 'Attendu : fines bandes horizontales scintillantes.'], [/^xy12/, 'Attendu : étoiles nettes, proches du Set de Base.'], [/^(xy|g1)/, 'Attendu : un reflet en diagonale, sur l\'illustration seulement.'], [/^sm/, 'Attendu : ondulations comme de l\'eau.'], [/^swsh/, 'Attendu : fines lignes verticales.'], [/^sv/, 'Attendu : un reflet lisse, à l\'horizontale.']].find(([r]) => r.test(id));
  return m && m[1] + ' Compare quand même avec une photo de la même carte.';
}
// Séries dont l'holo est fait de points ou d'étoiles. Le Bloc EX delta (ex11, ex13, ex15) a aussi un reflet uni.
export const points = c => !!c?.variants?.holo && !c.variants.reverse && (/^(base|gym|neo|ecard|si1|lc|dp|pl|hgss|col|ex([1-9]|10|12|14|16)-|pop[1-4]-)/.test(c.id) || /^ex13-10[34]$/.test(c.id)) && !/^(ex5-(9[0-9])|ex6-11[4-6]|ex14-[24]$)/.test(c.id);
export const ancienne = id => /^(base|gym|neo|ecard|lc|si1|wp)/.test(id || '');

export const GRADEURS = {
  PSA: ['https://www.psacard.com/cert/', /(^|\.)psacard\.com$/], CGC: ['https://www.cgccards.com/certlookup/', /(^|\.)(cgccards|cgcgrading|cgccomics)\.com$/], BGS: ['https://www.beckett.com/grading/card-lookup', /(^|\.)beckett\.com$/],
  PCA: ['https://www.pcagrade.com/', /(^|\.)pcagrade\.com$/], CollectAura: ['https://www.collectaura.com/en/pages/check-the-authenticity-of-a-card', /(^|\.)collectaura\.com$/], CCC: ['https://cccgrading.com/en/ccc-card-verification', /(^|\.)cccgrading\.com$/],
  SGC: ['https://gosgc.com/cert-code-lookup', /(^|\.)(gosgc|sgccard)\.com$/], TAG: ['https://my.taggrading.com/card/', /(^|\.)taggrading\.com$/], ACE: ['https://acegrading.com/cert/', /(^|\.)acegrading\.com$/] };

export const PRISES = [
  { id: 'recto', t: 'Recto, bien à plat', ou: C, com: 'Table unie, lumière de côté, sans flash. La carte remplit presque la photo.' },
  { id: 'dos', t: 'Dos, à côté d\'une vraie carte', ou: N, com: 'Deux cartes posées sur le dos du même fond uni, séparées de 2 cm. La carte sûre à gauche, la tienne à droite.' },
  { id: 'macrotexte', t: 'Très gros plan d\'un texte noir', ou: C, com: 'À 2 ou 3 cm, en mode macro ou avec une loupe. Vise le petit texte en bas.' },
  { id: 'macrobord', t: 'Très gros plan de la bordure', ou: N, com: 'À 2 ou 3 cm. Garde un bout de texte ou de cadre net dans l\'image.' },
  { id: 'video', t: 'Vidéo en tournant autour', ou: C, video: 1, com: '5 secondes, une seule lampe. La carte reste posée sur un fond uni, c\'est le téléphone qui bouge de gauche à droite.' },
  { id: 'rasante', t: 'Lumière rasante', ou: N, com: 'Pièce sombre, lampe posée presque au niveau de la carte.' },
  { id: 'tranche', t: 'Tranche de profil', ou: N, com: 'De très près, à côté de la tranche d\'une vraie carte.' },
  { id: 'lumiere', t: 'Lampe derrière', ou: N, com: 'Ta carte et une vraie, côte à côte, la même lampe derrière.' },
  { id: 'etiquette', t: 'QR code du boîtier', ou: G, com: 'De près et net. Il est souvent au dos.' },
  { id: 'bords', t: 'Les 4 bords du boîtier', ou: G, com: 'Lumière rasante, sur toute la longueur.' }];


// Ce que le scan vidéo mesure tout seul ; le reste du protocole est seulement listé
export const MESURES = {
  nue: ['existe', 'texte', 'miseenpage', 'couleurs', 'verso', 'dosforme', 'dosbleu', 'dosbrille', 'noir', 'bord', 'zone', 'scintille', 'empreinte', 'accord', 'motif', 'epais', 'tranche', 'couche'],
  scellee: ['existe', 'texte', 'miseenpage', 'couleurs', 'noir', 'zone', 'scintille', 'empreinte', 'motif', 'sachet'],
  gradee: ['existe', 'texte', 'miseenpage', 'couleurs', 'zone', 'scintille', 'empreinte', 'motif', 'etiqqr', 'etiqcarte', 'certmarques'] };
export const SCAN = {
  nue: [
    { id: 'recto', t: 'Le recto', dit: 'Montre le recto : la face avec l\'illustration.', s: 4, face: 'recto' },
    { id: 'dos', t: 'Le verso', dit: 'Retourne la carte : montre le dos bleu.', s: 4, face: 'dos' },
    { id: 'tranche', t: 'La tranche', dit: 'La tranche, de très près : n\'en montre que la moitié, bien droite dans la bande.', s: 4, large: 1, bande: 1 },
    { id: 'epais', t: 'L\'épaisseur', dit: 'À droite de ta carte, colle une vraie carte banale, à plat et tranches alignées. Sinon, touche « Passer ».', s: 4, large: 1, bande: 1, moitie: 1 },
    { id: 'texte', t: 'L\'écriture', dit: 'Recto : approche-toi du petit texte en bas, le plus près possible en restant net.', s: 4, large: 1 },
    { id: 'reflet', t: 'Recto en mouvement', dit: 'Recto : penche la carte ou le téléphone de tous les côtés, sans sortir du cadre. C\'est l\'étape la plus importante.', s: 14, bouge: 1, face: 'recto' },
    { id: 'dosreflet', t: 'Verso en mouvement', dit: 'Verso : fais pareil avec le dos.', s: 6, bouge: 1, face: 'dos' }],
  scellee: [
    { id: 'recto', t: 'Le recto', dit: 'Pose le sachet à plat, sans reflet, la carte bien dans le cadre.', s: 4 },
    { id: 'reflet', t: 'Les reflets', dit: 'Garde la carte dans le cadre et bouge doucement le téléphone.', s: 8, bouge: 1 },
    { id: 'texte', t: 'Le petit texte', dit: 'Approche-toi du copyright en bas de la carte, le plus près possible en restant net.', s: 4, large: 1 },
    { id: 'sachet', t: 'Le dos du sachet', dit: 'Retourne le sachet et cadre tout ce qui est écrit.', s: 4 }],
  gradee: [
    { id: 'recto', t: 'Le boîtier', sombre: 1, dit: 'Pose le boîtier à plat, bien entier dans le cadre.', s: 4, slab: 1 },
    { id: 'etiquette', t: 'L\'étiquette', sombre: 1, dit: 'Approche-toi de l\'étiquette du haut.', s: 4, large: 1 },
    { id: 'qr', t: 'Le QR code', sombre: 1, dit: 'Montre le QR code. Il est souvent au dos.', s: 4, large: 1, qr: 1 },
    { id: 'reflet', t: 'Les reflets', dit: 'Recto visible. Garde le boîtier dans le cadre et bouge doucement le téléphone.', s: 8, bouge: 1, slab: 1 }] };

// Cartes pour lesquelles de très bonnes copies sont signalées. Le détail et les sources : « research_notes/Copies Pokémon très bien faites ».
const COPIES = [
  [/^svp-085$/, 'Pikachu Van Gogh : une des cartes les plus copiées au monde.', ['Copyright : il faut une espace avant et après chaque barre « / ».', 'Au dos du sachet : « FR » lisible dans le petit onglet du logo de tri.', 'Soudures du haut et du bas différentes l\'une de l\'autre. Identiques, c\'est louche.', 'La carte n\'est pas holo : des couleurs qui bougent dessus sont un très mauvais signe.']],
  [/^sv09-184$/, 'Mélofée-ex de Lilie : une copie presque parfaite a été démontée sur la version japonaise.', ['Relief sur tout le personnage au lieu de quelques zones.', 'Points de couleur dans le noir du nom.', 'Carte environ une fois et demie plus épaisse.']],
  [/^me02-(125|130)$/, 'Méga-Dracaufeu X-ex : de bonnes copies circulent, y compris sur Vinted.', ['Flammes qui ne bougent pas avec la lumière.', 'Texture qui s\'arrête avant le numéro.', 'Copyright légèrement de travers.']],
  [/^swsh7-215$/, 'Noctali VMAX alternatif : des copies convaincantes sont signalées depuis 2026.', ['Paillettes jusque dans les cadres de texte.', 'Texture tachée ou trop espacée.', '« VMAX » moins net.']],
  [/^base1-([1-9]|1[0-6])$/, 'Holo du Set de Base : de bonnes copies anglaises circulent. Rien de documenté sur la version française.', ['PV et numéro trop fins.', 'Fin liseré noir sous les symboles de flamme.', 'Motif holo identique à une photo déjà vue en ligne.']]];
const COLLEES = { t: 'Carte souvent copiée en proxy : un faux recto brillant collé sur une vraie carte. Le dos est alors authentique et ne prouve rien.', l: ['Une couche en plus sur la tranche, côté illustration.', 'Un bord d\'autocollant parallèle au bord de la carte, visible aux coins.', 'Du brillant sur le texte ou le noir, ou un motif qui ne bouge pas avec la lumière.', 'Un recto beaucoup plus brillant que le dos, ou usé d\'un seul côté.'] };
// Cartes anciennes brillantes : le bon dos ne doit plus rassurer
export const collage = (c, ou) => !!c && /^(ex\d|pop|base|gym|neo|ecard|si1|lc)/.test(c.id) && (!!c.variants?.holo || !!ou && ou !== 'aucun' || /☆|★| ex$/.test(c.nom || ''));
export function copie(id, rare, colle) {
  const c = COPIES.find(([r]) => r.test(id || '')); if (c) return { t: c[1], l: c[2] }; if (colle) return COLLEES;
  return rare ? { t: 'Carte recherchée : c\'est ce type de carte que les bons faussaires copient.', l: ['Relief présent partout, ou qui s\'arrête net, au lieu de suivre le dessin.', 'Points de couleur dans le noir du nom.', 'Épaisseur différente d\'une vraie carte.'] } : null;
}
