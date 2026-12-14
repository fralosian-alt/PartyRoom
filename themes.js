'use strict';
/*
 * Banco de temas do jogo.
 * Para adicionar temas: inclua uma linha em RAW no formato [categoria, 'emoji', 'Texto do tema'].
 * Para criar uma categoria nova: inclua em CATEGORIES e use o mesmo id em RAW.
 * (O anfitrião também pode adicionar temas personalizados direto na sala de espera.)
 */

const CATEGORIES = [
  { id: 'animais', name: 'Animais e natureza', emoji: '🦁' },
  { id: 'comida', name: 'Comidas e bebidas', emoji: '🍕' },
  { id: 'lugares', name: 'Lugares', emoji: '🌍' },
  { id: 'entretenimento', name: 'Filmes, séries e jogos', emoji: '🎬' },
  { id: 'pessoas', name: 'Pessoas e profissões', emoji: '🧑‍🚀' },
  { id: 'objetos', name: 'Casa, escola e objetos', emoji: '🛋️' },
  { id: 'esportes', name: 'Esportes e veículos', emoji: '⚽' },
  { id: 'marcas', name: 'Marcas e tecnologia', emoji: '🏷️' },
];

const RAW = [
  // Animais e natureza
  ['animais', '🦁', 'Animais'],
  ['animais', '🐠', 'Animais que vivem na água'],
  ['animais', '🦜', 'Aves'],
  ['animais', '🐛', 'Insetos e bichinhos'],
  ['animais', '🐄', 'Animais de fazenda'],
  ['animais', '🐒', 'Animais da selva'],
  ['animais', '🐶', 'Animais de estimação'],
  ['animais', '🌻', 'Flores e plantas'],
  ['animais', '🏖️', 'Coisas que encontramos na praia'],
  ['animais', '🌲', 'Coisas que encontramos na floresta'],
  ['animais', '🌦️', 'Fenômenos da natureza e clima'],
  ['animais', '🦓', 'Coisas que encontramos no zoológico'],
  ['animais', '🦖', 'Animais pré-históricos e extintos'],

  // Comidas e bebidas
  ['comida', '🍕', 'Comidas'],
  ['comida', '🍓', 'Frutas'],
  ['comida', '🥕', 'Legumes e verduras'],
  ['comida', '🥤', 'Bebidas'],
  ['comida', '🍰', 'Doces e sobremesas'],
  ['comida', '🛒', 'Coisas que têm no supermercado'],
  ['comida', '🥐', 'Coisas do café da manhã'],
  ['comida', '🍛', 'Pratos típicos brasileiros'],
  ['comida', '🧂', 'Ingredientes de cozinha'],
  ['comida', '🥖', 'Coisas que têm numa padaria'],
  ['comida', '🍦', 'Sabores de sorvete'],
  ['comida', '🍔', 'Lanches e fast-food'],
  ['comida', '🌿', 'Temperos e ervas'],
  ['comida', '🍕', 'Sabores de pizza'],
  ['comida', '🍹', 'Coisas que pedimos num bar'],

  // Lugares
  ['lugares', '🌍', 'Países'],
  ['lugares', '🏙️', 'Cidades'],
  ['lugares', '🏛️', 'Capitais do mundo'],
  ['lugares', '🇧🇷', 'Cidades e estados do Brasil'],
  ['lugares', '🗽', 'Pontos turísticos'],
  ['lugares', '🧳', 'Lugares para passar as férias'],
  ['lugares', '🏬', 'Lugares dentro de uma cidade'],
  ['lugares', '🏔️', 'Rios, mares e montanhas'],
  ['lugares', '🏝️', 'Ilhas e praias famosas'],
  ['lugares', '🍽️', 'Tipos de restaurante e lugares para comer'],
  ['lugares', '🏥', 'Coisas que encontramos no hospital'],
  ['lugares', '🚦', 'Coisas que encontramos na rua'],
  ['lugares', '🎢', 'Coisas que encontramos no parque de diversões'],

  // Filmes, séries e jogos
  ['entretenimento', '🎬', 'Filmes'],
  ['entretenimento', '📺', 'Séries'],
  ['entretenimento', '🎨', 'Desenhos animados'],
  ['entretenimento', '🦸', 'Personagens de filmes, séries e jogos'],
  ['entretenimento', '🎮', 'Jogos (videogame e tabuleiro)'],
  ['entretenimento', '🎤', 'Cantores e bandas'],
  ['entretenimento', '🎵', 'Músicas'],
  ['entretenimento', '📚', 'Livros'],
  ['entretenimento', '🦹', 'Heróis e vilões'],
  ['entretenimento', '📱', 'Youtubers e influenciadores'],
  ['entretenimento', '🎸', 'Instrumentos musicais'],
  ['entretenimento', '📺', 'Novelas e programas de TV'],
  ['entretenimento', '🧙', 'Personagens de contos de fadas'],
  ['entretenimento', '🎃', 'Coisas de filme de terror'],

  // Pessoas e profissões
  ['pessoas', '👷', 'Profissões'],
  ['pessoas', '⭐', 'Celebridades'],
  ['pessoas', '🧑', 'Nomes de pessoas'],
  ['pessoas', '🦵', 'Partes do corpo'],
  ['pessoas', '😀', 'Sentimentos e emoções'],
  ['pessoas', '🪥', 'Coisas que fazemos no dia a dia (verbos)'],
  ['pessoas', '🏺', 'Personalidades históricas'],
  ['pessoas', '🔬', 'Cientistas e inventores'],
  ['pessoas', '🎉', 'Coisas que encontramos numa festa'],
  ['pessoas', '💍', 'Coisas de casamento'],
  ['pessoas', '🎅', 'Coisas de Natal'],
  ['pessoas', '👗', 'Peças de roupa e acessórios'],

  // Casa, escola e objetos
  ['objetos', '🛋️', 'Objetos encontrados em uma casa'],
  ['objetos', '🎒', 'Coisas que encontramos na escola'],
  ['objetos', '🚿', 'Coisas que encontramos no banheiro'],
  ['objetos', '🍳', 'Coisas que encontramos na cozinha'],
  ['objetos', '🛏️', 'Coisas que encontramos no quarto'],
  ['objetos', '🧳', 'Coisas que levamos numa mala de viagem'],
  ['objetos', '🔧', 'Ferramentas'],
  ['objetos', '📎', 'Material de escritório'],
  ['objetos', '🧸', 'Brinquedos'],
  ['objetos', '📱', 'Aparelhos eletrônicos'],
  ['objetos', '🧼', 'Produtos de limpeza e higiene'],
  ['objetos', '🪑', 'Móveis'],
  ['objetos', '💼', 'Coisas que encontramos num escritório'],
  ['objetos', '👜', 'Coisas que levamos na bolsa ou mochila'],

  // Esportes e veículos
  ['esportes', '⚽', 'Esportes'],
  ['esportes', '🏟️', 'Times de futebol'],
  ['esportes', '🥅', 'Jogadores de futebol'],
  ['esportes', '🚗', 'Veículos'],
  ['esportes', '🚙', 'Marcas e modelos de carro'],
  ['esportes', '✈️', 'Coisas que voam'],
  ['esportes', '🏅', 'Modalidades olímpicas'],
  ['esportes', '🏋️', 'Coisas que encontramos numa academia'],
  ['esportes', '🏆', 'Campeonatos e torneios'],
  ['esportes', '⛵', 'Coisas que navegam'],

  // Marcas e tecnologia
  ['marcas', '🏷️', 'Marcas'],
  ['marcas', '👟', 'Marcas de roupa e calçado'],
  ['marcas', '🥫', 'Marcas de comida e bebida'],
  ['marcas', '🏪', 'Lojas e redes de varejo'],
  ['marcas', '📲', 'Aplicativos e sites'],
  ['marcas', '💻', 'Empresas de tecnologia'],
  ['marcas', '🧴', 'Marcas de beleza e perfumaria'],
  ['marcas', '📡', 'Redes sociais e plataformas de streaming'],
];

const THEMES = RAW.map(([c, e, t], i) => ({ id: 't' + i, c, e, t }));

module.exports = { THEMES, CATEGORIES };
