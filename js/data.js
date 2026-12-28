/* Les 51 cartes : [identifiant, niveau 1 à 4, anglais, français, famille]. Le niveau et les pièges se règlent ici. */
const CARTES = [
  ["read", 1, "Read", "Lire", "v"],
  ["listen", 1, "Listen", "Écouter", "v"],
  ["write", 1, "Write", "Écrire", "v"],
  ["who_date", 3, "Who wants to write the date?", "Qui veut écrire la date ?", "q"],
  ["whats_date", 1, "What's the date?", "Quelle est la date ?", "q"],
  ["problem", 1, "There is a problem.", "Il y a un problème.", "s"],
  ["mistake", 3, "There is a mistake.", "Il y a une erreur.", "s"],
  ["spell", 3, "Can you spell the word?", "Peux-tu épeler le mot ?", "d"],
  ["comma", 4, "There's a comma missing.", "Il manque la virgule.", "s"],
  ["capital", 4, "It needs a capital letter.", "Il faut une majuscule.", "s"],
  ["spelling_mistake", 4, "There's a spelling mistake.", "L'orthographe est fausse.", "s"],
  ["two_minutes", 2, "You have two minutes.", "Vous avez deux minutes.", "s"],
  ["board", 2, "Look at the board.", "Regardez le tableau.", "o"],
  ["underline", 3, "Underline", "Souligner", "v"],
  ["highlight", 4, "Highlight", "Surligner", "v"],
  ["watch", 1, "Watch", "Regarder", "v"],
  ["speak", 2, "Speak / Say", "Parler / Dire", "v"],
  ["answer", 1, "Answer", "Répondre", "v"],
  ["draw", 1, "Draw", "Dessiner", "v"],
  ["cross_out", 4, "Cross out", "Barrer", "v"],
  ["spot", 3, "Spot / Find", "Trouver", "v"],
  ["please", 1, "Please", "S'il vous plaît", "p"],
  ["thank_you", 1, "Thank you", "Merci", "p"],
  ["bless_you", 4, "Bless you", "À vos souhaits", "p"],
  ["dont_understand", 2, "I don't understand.", "Je ne comprends pas.", "s"],
  ["help_me", 2, "Class, help me.", "Classe, aidez-moi.", "o"],
  ["english_for", 3, "What's the English for…?", "Comment dit-on en anglais… ?", "q"],
  ["nurse", 3, "May I go to the nurse?", "Est-ce que je peux aller à l'infirmerie ?", "d"],
  ["forgotten_notebook", 4, "I have forgotten my notebook.", "J'ai oublié mon cahier.", "s"],
  ["whiteboard_pen", 4, "I need a whiteboard pen.", "J'ai besoin d'un marqueur pour ardoise.", "s"],
  ["bin", 3, "May I go to the bin?", "Est-ce que je peux aller à la poubelle ?", "d"],
  ["dont_know", 1, "I don't know.", "Je ne sais pas.", "s"],
  ["late", 2, "Sorry, I'm late.", "Désolé, je suis en retard.", "p"],
  ["no_notebook", 3, "I don't have my notebook.", "Je n'ai pas mon cahier.", "s"],
  ["cheer_song", 4, "Can I choose a cheer song?", "Est-ce que je peux choisir une chanson d'encouragement ?", "d"],
  ["agree", 1, "I agree.", "Je suis d'accord.", "a"],
  ["disagree", 2, "I disagree.", "Je ne suis pas d'accord.", "a"],
  ["do_you_agree", 2, "Do you agree?", "Es-tu d'accord ?", "q"],
  ["tissue", 3, "May I have a tissue, please?", "Puis-je avoir un mouchoir, s'il vous plaît ?", "d"],
  ["what_think", 3, "What do you think?", "Que penses-tu ?", "q"],
  ["to_my_mind", 4, "To my mind", "Selon moi", "a"],
  ["not_sure", 3, "I'm not sure.", "Je ne suis pas certain.", "a"],
  ["explain_more", 4, "Can you explain more?", "Peux-tu développer ?", "d"],
  ["vote", 2, "Let's vote!", "Votons !", "o"],
  ["what_about_you", 2, "What about you?", "Et toi ?", "q"],
  ["good_idea", 1, "Good idea!", "C'est une bonne idée !", "a"],
  ["i_think", 2, "I think", "Je pense", "a"],
  ["your_turn", 2, "It's your turn.", "C'est ton tour.", "o"],
  ["share_info", 4, "Let's share our information.", "Partageons nos informations.", "o"],
  ["repeat", 2, "Can you repeat?", "Peux-tu répéter ?", "d"],
  ["more_slowly", 3, "Can you speak more slowly?", "Peux-tu parler plus lentement ?", "d"],
].map(([id, niv, en, fr, fam]) => ({ id, niv, en, fr, fam }));
/* cartes animées : trois images qui défilent quand on pivote la carte (img/a) */
const ANIMEES = new Set(['listen', 'read', 'thank_you', 'good_idea', 'late', 'help_me', 'two_minutes', 'your_turn', 'more_slowly', 'tissue', 'bin', 'spot', 'bless_you', 'cheer_song', 'explain_more', 'highlight']);
const PAR_ID = Object.fromEntries(CARTES.map(c => [c.id, c]));

/* Les cartes que l'on confond facilement : elles servent de mauvaises réponses en priorité. */
const PIEGES = [
  ['mistake', 'problem', 'spelling_mistake'], ['comma', 'capital', 'spelling_mistake', 'mistake'], ['forgotten_notebook', 'no_notebook', 'whiteboard_pen'],
  ['agree', 'disagree', 'do_you_agree', 'not_sure'], ['dont_know', 'dont_understand', 'not_sure'], ['repeat', 'more_slowly', 'explain_more', 'spell'],
  ['underline', 'highlight', 'cross_out', 'write'], ['watch', 'listen', 'read'], ['speak', 'answer', 'listen'], ['i_think', 'to_my_mind', 'not_sure'], ['what_think', 'what_about_you', 'do_you_agree'],
  ['nurse', 'bin', 'tissue', 'cheer_song'], ['whats_date', 'who_date', 'english_for'], ['please', 'thank_you', 'bless_you', 'late'], ['vote', 'your_turn', 'share_info', 'good_idea'],
  ['spot', 'draw', 'write'], ['help_me', 'share_info', 'vote'], ['board', 'your_turn', 'two_minutes'],
];

/* Mode « remets les mots » : les intrus glissés parmi les bons mots. Pour un mot seul, ce sont des lettres. */
const INTRUS = {
  speak: ['speech', 'tell'], spot: ['found', 'stop'],
  read: ['i', 'o'], listen: ['c', 'a'], write: ['h', 'a'], draw: ['o', 'e'], watch: ['e', 'o'], answer: ['c', 'i'], please: ['i', 'z'], underline: ['a', 'y', 'm'], highlight: ['e', 'y', 'u'],
  who_date: ['which', 'want', 'day'], whats_date: ["who's", 'day'], problem: ['are', 'an'], mistake: ['are', 'an', 'make'], spell: ['world', 'spelling', 'do'], comma: ['miss', 'an', 'there'], capital: ['need', 'an', 'big'], spelling_mistake: ['spell', 'an', 'there'],
  two_minutes: ['has', 'minute'], board: ['watch', 'bored'], cross_out: ['off', 'across', 'up'], thank_you: ['thanks', 'your'], bless_you: ['your', 'blessed', 'me'], dont_understand: ["doesn't", 'understood'], help_me: ['my', 'helps'], english_for: ['French', "who's", 'in'],
  nurse: ['going', 'at', 'me'], forgotten_notebook: ['has', 'forget', 'me'], whiteboard_pen: ['needs', 'pencil', 'an'], bin: ['been', 'goes', 'at'], dont_know: ["doesn't", 'now'], late: ["I've", 'last'], no_notebook: ["doesn't", 'has', 'me'], cheer_song: ['chose', 'sing', 'an'],
  agree: ['am', 'agreed'], disagree: ['am', 'agree'], do_you_agree: ['are', 'agreed'], tissue: ['has', 'an', 'me'], what_think: ['are', 'thing', 'does'], to_my_mind: ['at', 'me', 'mine'], not_sure: ["don't", 'shore', "I've"], explain_more: ['explains', 'much', 'your'],
  vote: ['votes', 'we'], what_about_you: ['who', 'your'], good_idea: ['well', 'an'], i_think: ['thing', 'am'], your_turn: ['its', 'you'], share_info: ['informations', 'us', 'lets'], repeat: ['repeats', 'your'], more_slowly: ['slow', 'say', 'most'],
};
/* découpe une carte en mots (ou en lettres), avec la ponctuation finale à part */
function decoupe(c) { if (!INTRUS[c.id]) return null; const fin = (c.en.match(/[.?!…]+$/) || [''])[0], t = c.en.slice(0, c.en.length - fin.length), L = t.split(' '), lettres = L.length === 1; const mots = lettres ? [...t.toLowerCase()] : L.map((m, i) => i && L[i - 1] !== '/' || /^I('|$)/.test(m) ? m : m.toLowerCase()); return { mots, fin, lettres, intrus: INTRUS[c.id] }; }

/* les mots à savoir écrire dans chaque phrase : on les complète lettre par lettre */
const CLES = {
  speak: ['speak', 'say'], spot: ['spot', 'find'], who_date: ['wants', 'write', 'date'], whats_date: ['date'], problem: ['there', 'problem'], mistake: ['there', 'mistake'], spell: ['spell', 'word'], comma: ['comma', 'missing'], capital: ['needs', 'capital', 'letter'], spelling_mistake: ['spelling', 'mistake'],
  two_minutes: ['have', 'minutes'], board: ['look', 'board'], cross_out: ['cross'], thank_you: ['thank', 'you'], bless_you: ['bless', 'you'], dont_understand: ['understand'], help_me: ['class', 'help'], english_for: ['English'], nurse: ['nurse'], forgotten_notebook: ['forgotten', 'notebook'], whiteboard_pen: ['need', 'whiteboard'],
  bin: ['bin'], dont_know: ['know'], late: ['sorry', 'late'], no_notebook: ['have', 'notebook'], cheer_song: ['choose', 'cheer', 'song'], agree: ['agree'], disagree: ['disagree'], do_you_agree: ['agree'], tissue: ['have', 'tissue', 'please'], what_think: ['what', 'think'], to_my_mind: ['mind'], not_sure: ['sure'], explain_more: ['explain', 'more'],
  vote: ['vote'], what_about_you: ['what', 'about'], good_idea: ['good', 'idea'], i_think: ['think'], your_turn: ['your', 'turn'], share_info: ['share', 'information'], repeat: ['repeat'], more_slowly: ['speak', 'more', 'slowly'],
};
/* les lettres que l'on confond en écrivant au son */
const VOISINES = { a: 'eo', e: 'ai', i: 'ey', o: 'ua', u: 'ow', y: 'ie', c: 'ks', k: 'cq', s: 'cz', g: 'jh', h: 'gw', t: 'dh', d: 't', p: 'b', b: 'p', m: 'n', n: 'm', l: 'r', r: 'l', w: 'uv', f: 'v', v: 'f' };
/* une phrase où un seul mot est à écrire : le début et la fin sont donnés */
function decoupeLettres(c, cle) {
  if (!CLES[c.id]) return null; const fin = (c.en.match(/[.?!…]+$/) || [''])[0], T = c.en.slice(0, c.en.length - fin.length).split(' '), i = T.findIndex(m => m.replace(/[^A-Za-z]+$/, '').toLowerCase() === cle.toLowerCase()); if (i < 0) return null; const mot = T[i].replace(/[^A-Za-z]+$/, ''), suite = T[i].slice(mot.length), mots = [...mot.toLowerCase()], V = [];
  for (const l of mots) for (const x of VOISINES[l] || '') if (!mots.includes(x) && !V.includes(x)) V.push(x); return { mots, fin, lettres: true, intrus: V, cache: cle, maj: mot[0] !== mots[0], avant: T.slice(0, i).join(' '), apres: (suite + ' ' + T.slice(i + 1).join(' ')).trimEnd() };
}

const NIVEAUX = {
  1: { cle: 'facile', nom: 'Facile', pts: 10, pastel: '#c4f3dc', flash: '#00c98b', fonce: '#04724f' },
  2: { cle: 'moyen', nom: 'Moyen', pts: 20, pastel: '#ffcfe3', flash: '#ff2e93', fonce: '#b3105c' },
  3: { cle: 'difficile', nom: 'Difficile', pts: 30, pastel: '#ddccff', flash: '#8a3dff', fonce: '#5a17c4' },
  4: { cle: 'expert', nom: 'Expert', pts: 50, pastel: '#fff0a0', flash: '#ffcf00', fonce: '#7a5200' },
};

/* Les cartes bonus. « poids » : plus c'est haut, plus on la trouve souvent. */
const BONUS = {
  double: { nom: 'Double chantilly', court: '× 2', effet: 'Points × 2', gros: '× 2', mult: 2, detail: 'Si tu trouves, la carte rapporte deux fois plus de points.', poids: 24, a: '#ff2e93', b: '#ffd0e6' },
  triple: { nom: 'Triple cerise', court: '× 3', effet: 'Points × 3', gros: '× 3', mult: 3, detail: 'Si tu trouves, la carte rapporte trois fois plus de points.', poids: 7, a: '#00c2e0', b: '#c6f6ff' },
  croque: { nom: 'Croque-erreur', court: 'Croque', effet: 'Mange une erreur', croque: 1, gros: 'Miam !', detail: 'Il mange une mauvaise réponse, ou tous les mots-pièges.', poids: 24, a: '#d6d400', b: '#fbffb0' },
  oeil: { nom: 'Coup d’œil', court: 'Dessin', effet: 'Montre le dessin', dessin: 1, gros: 'Indice', detail: 'Il montre le dessin caché pendant la question.', poids: 26, a: '#12c98f', b: '#c4f7e2' },
  chance: { nom: 'Sucre magique', court: 'Joker', effet: 'Une erreur ne compte pas', joker: 1, gros: 'Joker', detail: 'Si tu te trompes, ça ne compte pas et ton combo continue.', poids: 22, a: '#9a5bff', b: '#e8dbff' },
  pluie: { nom: 'Pluie de bonbons', court: '+ 50', effet: '+ 50 points', gros: '+ 50', plus: 50, avec: 'la pluie', detail: 'Si tu trouves, tu gagnes 50 points de plus.', poids: 14, a: '#1d9bff', b: '#cdeaff' },
  /* bonus rares. rare 1 : carte en relief ; rare 2 : carte lenticulaire, l'image bouge quand on la pivote ; rare 5 : paillettes liquides, dans le rond [x, y, rayon, sorte] */
  x5: { nom: 'Fusée Momo', court: '× 5', effet: 'Points × 5', gros: '× 5', mult: 5, son: 'triple', detail: 'Carte rare en relief ! Si tu trouves, tu marques cinq fois plus de points.', poids: 0, rare: 1, img: 'x5', a: '#8a3dff', b: '#ddccff' },
  tresor: { nom: 'Trésor de Goo', court: '+ 150', effet: '+ 150 points', gros: '+ 150', plus: 150, avec: 'le trésor', detail: 'Carte rare en relief ! Si tu trouves, tu gagnes 150 points de plus.', poids: 0, rare: 1, img: 'or', a: '#ff9d00', b: '#fff0a0' },
  magie: { nom: 'Abracadabra', court: 'Magie', effet: 'Dessin + erreurs effacées', dessin: 1, croque: 1, gros: 'Magie !', detail: 'Carte rare qui bouge ! Elle montre le dessin et fait disparaître une erreur, ou tous les mots-pièges.', poids: 0, rare: 2, img: 'magie', a: '#8a3dff', b: '#ddccff' },
  cadeau: { nom: 'Boîte à surprise', court: '1 sachet', effet: '+ 1 sachet à gratter', gros: 'Cadeau !', tickets: 1, detail: 'Carte rare qui bouge ! Si tu trouves, tu gagnes un sachet de cartes à gratter.', poids: 0, rare: 2, img: 'cadeau', a: '#00b4d8', b: '#c6f6ff' },
  sirene: { nom: 'Sirène Goo', court: '× 4', effet: 'Points × 4', gros: '× 4', mult: 4, son: 'pluie', detail: 'Carte rare en relief ! Si tu trouves, tu marques quatre fois plus de points.', poids: 0, rare: 1, img: 'sirene', a: '#00b4d8', b: '#c6f6ff' },
  dragon: { nom: 'Dragon Fizz', court: '+ 200', effet: '+ 200 points', gros: '+ 200', plus: 200, avec: 'le dragon', son: 'niveau', detail: 'Carte rare en relief ! Si tu trouves, tu gagnes 200 points de plus.', poids: 0, rare: 1, img: 'dragon', a: '#ff5a8a', b: '#ffd6e4' },
  licorne: { nom: 'Licorne Momo', court: 'En or', effet: 'La carte devient dorée', gros: 'En or !', or: 1, son: 'brille', detail: 'Carte rare en relief ! Si tu trouves, la carte devient dorée tout de suite.', poids: 0, rare: 1, img: 'licorne', a: '#9a5bff', b: '#e8dbff' },
  rock: { nom: 'Fizz rockstar', court: '2 jetons', effet: '+ 2 jetons', gros: '2 jetons !', jetons: 2, son: 'triple', detail: 'Carte rare en relief ! Si tu trouves, tu gagnes 2 jetons pour le distributeur.', poids: 0, rare: 1, img: 'rock', a: '#e000a0', b: '#ffd0f0' },
  gateau: { nom: 'Joyeux gâteau', court: '2 sachets', effet: '+ 2 sachets à gratter', gros: 'Souffle !', tickets: 2, son: 'niveau', detail: 'Carte rare qui bouge ! Si tu trouves, tu gagnes 2 sachets de cartes à gratter.', poids: 0, rare: 2, img: 'gateau', a: '#ff2e93', b: '#ffd0e6' },
  oeuf: { nom: 'Œuf surprise', court: 'Squishy', effet: 'Un squishy offert', gros: 'Crac !', squishy: 1, son: 'oeil', detail: 'Carte rare qui bouge ! Si tu trouves, un squishy sort de l’œuf.', poids: 0, rare: 2, img: 'oeuf', a: '#00a878', b: '#c4f7e2' },
  disco: { nom: 'Disco Goo', court: '× 6', effet: 'Points × 6', gros: '× 6', mult: 6, son: 'triple', detail: 'Carte rare qui bouge ! Si tu trouves, tu marques six fois plus de points.', poids: 0, rare: 2, img: 'disco', a: '#7a2bff', b: '#ddccff' },
  ninja: { nom: 'Ninja Fizz', court: '× 2 +', effet: 'Erreurs effacées, points × 2', gros: 'Pouf !', croque: 1, mult: 2, son: 'croque', detail: 'Carte rare qui bouge ! Il fait disparaître une erreur ou tous les mots-pièges, et double tes points.', poids: 0, rare: 2, img: 'ninja', a: '#e0407a', b: '#fbffb0' },
  neige: { nom: 'Boule à neige', court: 'Joker +', effet: 'Dessin + joker', gros: 'Secoue !', dessin: 1, joker: 1, son: 'chance', detail: 'Carte rare à secouer ! Elle montre le dessin, et une erreur ne compte pas.', poids: 0, rare: 5, img: 'neige', rond: [.505, .42, .405, 1], a: '#1d7bff', b: '#cdeaff' },
  potion: { nom: 'Potion magique', court: 'Surprise', effet: '+ 1 sachet surprise', gros: 'Glou glou !', surprises: 1, son: 'chance', detail: 'Carte rare à secouer ! Si tu trouves, tu gagnes un sachet surprise.', poids: 0, rare: 5, img: 'potion', rond: [.504, .577, .385, 2], a: '#8a3dff', b: '#ddccff' },
  star: { nom: 'Superstar', court: '× 10', effet: 'Points × 10', gros: '× 10', mult: 10, son: 'niveau', detail: 'Carte rare en relief ! Si tu trouves, tu marques dix fois plus de points.', poids: 0, rare: 1, img: 'star', a: '#ff9d00', b: '#fff0a0' },
  gum: { nom: 'Bulle géante', court: 'Cadeaux', effet: '+ 1 jeton + 1 sachet', gros: 'Pop !', jetons: 1, tickets: 1, son: 'chance', detail: 'Carte rare qui bouge ! Si tu trouves, tu gagnes un jeton et un sachet à gratter.', poids: 0, rare: 2, img: 'gum', a: '#ff4fa3', b: '#ffd0e6' },
  /* cartes royales : seulement dans le coffre du mode Ultime */
  reine: { nom: 'Reine Momo', court: '× 15', effet: 'Points × 15', gros: '× 15', mult: 15, son: 'niveau', detail: 'Carte royale en relief ! Si tu trouves, tu marques quinze fois plus de points.', poids: 0, rare: 1, royal: 1, img: 'reine', a: '#e0208a', b: '#ffd0e6' },
  phenix: { nom: 'Phénix Fizz', court: 'Tout !', effet: 'Dessin, joker et points × 3', gros: 'Tout !', dessin: 1, croque: 1, joker: 1, mult: 3, son: 'triple', detail: 'Carte royale en relief ! Le dessin s’affiche, une mauvaise réponse disparaît, une erreur ne compte pas, et tes points sont triplés.', poids: 0, rare: 1, royal: 1, img: 'phenix', a: '#ff6a1f', b: '#ffe0b0' },
  carrosse: { nom: 'Carrosse magique', court: '3 jetons', effet: '+ 3 jetons', gros: '3 jetons !', jetons: 3, son: 'brille', detail: 'Carte royale qui bouge ! Si tu trouves, tu gagnes 3 jetons pour le distributeur.', poids: 0, rare: 2, royal: 1, img: 'carrosse', a: '#7a2bff', b: '#ddccff' },
  boule: { nom: 'Boule de cristal', court: 'Squishy +', effet: 'Un squishy + 1 sachet', gros: 'Je vois…', squishy: 1, tickets: 1, son: 'chance', detail: 'Carte royale à secouer ! Si tu trouves, tu gagnes un squishy et un sachet à gratter.', poids: 0, rare: 5, royal: 1, img: 'boule', rond: [.53, .397, .383, 1], a: '#00a8c8', b: '#c6f6ff' },
  paillettes: { nom: 'Paillettes', court: 'Brille', effet: 'La carte devient brillante', brille: 1, gros: 'Brille !', detail: 'Si tu trouves, la carte devient brillante tout de suite.', poids: 9, a: '#ff5a5f', b: '#ffd6d3' },
};
const TITRES = ['Guimauve', 'Caramel', 'Nougat', 'Praline', 'Dragée', 'Berlingot', 'Calisson', 'Sucette d’or', 'Reine des bonbons'];

/* Les stickers à gagner dans les défis, pensés pour Messages. */
const CADEAUX = [
  ['bff', 'BFF!', 'Meilleures amies pour la vie'], ['lol', 'LOL!', 'Mort de rire'], ['goodnight', 'Good night!', 'Bonne nuit !'], ['omg', 'OMG!', 'Oh mon Dieu !'], ['letsgo', 'Let’s go!', 'On y va !'], ['hungry', 'I’m hungry!', 'J’ai faim !'],
  ['missyou', 'Miss you!', 'Tu me manques !'], ['queen', 'Queen!', 'Reine !'], ['noway', 'No way!', 'Pas question !'], ['sorry', 'Sorry!', 'Désolée !'], ['goodluck', 'Good luck!', 'Bonne chance !'], ['birthday', 'Happy birthday!', 'Joyeux anniversaire !'],
  ['sixseven', '6 7!', 'Personne ne sait ce que ça veut dire'], ['what', 'What?!', 'Quoi ?!'], ['jetaime', 'Je t’aime !', 'I love you!'], ['bisous', 'Bisous !', 'Kisses!'], ['mdr', 'MDR !', 'LOL!'], ['bruh', 'Bruh…', 'Sérieux…'],
  ['slay', 'Slay!', 'Tu déchires !'], ['chut', 'Chut !', 'Shh!'], ['calin', 'Câlin !', 'Hug!'], ['cringe', 'Cringe!', 'La gêne…'], ['jarrive', 'J’arrive !', 'I’m coming!'], ['tropmignon', 'Trop mignon !', 'So cute!'],
  ['coincoin', 'Coin coin !', 'Quack quack!'], ['prout', 'Prout !', 'Toot!'], ['pasenvie', 'Pas envie !', 'I don’t feel like it!'], ['ausecours', 'Au secours !', 'Help!'],
  ['cestmoi', 'That’s me!', 'C’est moi !'], ['jadore', 'Love it!', 'J’adore !'], ['besties', 'Besties!', 'Meilleures copines'], ['trophee', 'Champion!', 'Championne !'], ['patience', 'J’attends…', 'I’m waiting…'],
].map(([id, en, fr]) => ({ id, en, fr }));
/* Les stickers gagnés viennent aussi se coller à l'écran pendant les parties : ceux qui félicitent, ceux qui consolent. */
const DROLES = { bravo: ['slay', 'letsgo', 'queen', 'omg', 'lol', 'mdr', 'sixseven', 'coincoin', 'tropmignon', 'jetaime', 'bisous', 'calin', 'jadore', 'trophee', 'cestmoi', 'besties'], oups: ['bruh', 'cringe', 'what', 'noway', 'prout', 'ausecours', 'pasenvie', 'sorry', 'patience'] };
/* La super copine, sur l'accueil : une phrase en anglais, sa traduction. {n} : le prénom, s'il est écrit dans les réglages. */
const COPINE = [['Hi{n}!', 'Salut{n} !'], ['Ready to play?', 'Prête à jouer ?'], ['Nice to see you!', 'Contente de te voir !'], ['You can do it!', 'Tu peux y arriver !'], ['Pick a pack!', 'Choisis un sachet !'], ['Have fun!', 'Amuse-toi bien !'], ['How are you?', 'Comment ça va ?'], ['You are amazing!', 'Tu es géniale !'], ['What’s up{n}?', 'Quoi de neuf{n} ?'], ['Let’s have some fun!', 'On va bien s’amuser !']];
/* Les défis surprise. vies : nombre d'erreurs qui font perdre. temps : secondes de réflexion (l'horloge s'arrête entre deux cartes). */
const DEFIS = {
  oreille: { nom: 'Oreille magique', regle: 'Aucun texte ! Écoute 3 phrases et écris-les en anglais. Tu as 2 cœurs.', n: 3, vies: 2 },
  chrono: { nom: 'Contre la montre', regle: '5 cartes, 25 secondes de réflexion. Une erreur coûte 3 secondes.', n: 5, temps: 25 },
  zero: { nom: 'Zéro faute', regle: '3 phrases à remettre en anglais, avec deux fois plus de pièges. Une seule erreur et c’est fini !', n: 3, vies: 1, pieges: 3 },
};
