'use strict';
// Público geral. Formato: "Nome|pista|pista". Evite definições e menções ao próprio nome.
const BANCO = {
  'Desenho ou animação': `Mickey Mouse|apareceu num curta sonoro de 1928|seu primeiro nome de trabalho foi Mortimer
Pato Donald|surgiu como personagem coadjuvante num curta dos anos 1930|sua voz original foi criada por Clarence Nash
Bob Esponja|a ideia nasceu de um livro educativo sobre vida marinha|seu endereço fictício inclui uma rua chamada Concha
Homer Simpson|a família foi criada para uma série de curtas exibidos antes de outro programa|seu segundo nome é Jay
Scooby-Doo|o grupo de amigos viaja numa van chamada Máquina Mistério|seu bordão costuma repetir um som de duas sílabas
Pernalonga|estreou oficialmente num curta de 1940|ficou conhecido por perguntar “What's up, doc?”
Shrek|a primeira adaptação cinematográfica foi inspirada num livro ilustrado de William Steig|sua história brinca com contos de fadas
Elsa|a personagem foi inspirada livremente numa figura de um conto de Hans Christian Andersen|sua irmã mais nova se chama Anna
Simba|seu nome vem de uma palavra suaíli associada à realeza animal|a história acompanha a passagem da infância à liderança
Buzz Lightyear|o nome homenageia um astronauta da missão Apollo 11 e evoca exploração|seu traje tem um botão que abre asas
Mônica|Mauricio de Sousa criou a personagem inspirando-se em uma de suas filhas|ela estreou nos quadrinhos em 1963
Cebolinha|seus planos costumam envolver um grupo de amigos e um coelho de pano|a fala troca o som de uma consoante
Peppa Pig|a série britânica estreou em 2004|sua família inclui George, Mummy Pig e Daddy Pig
Tom|a dupla de perseguição estreou em curtas de cinema em 1940|em geral, os episódios quase não têm falas
Picapau|a primeira aparição foi num curta de 1940|Walter Lantz criou o personagem para o cinema
Stitch|o número de identificação usado no laboratório é 626|a história se passa em parte na ilha havaiana de Kauai
Nemo|a animação da Pixar acompanha uma viagem pelo oceano|seu pai recebe ajuda de uma companheira esquecida
Minion|os ajudantes amarelos falam uma mistura inventada de palavras e idiomas|ganharam destaque numa série de filmes de animação
Garfield|Jim Davis criou as tiras publicadas a partir de 1978|seu dono se chama Jon e o cão da casa é Odie
Olaf|o boneco nasceu de uma lembrança feliz compartilhada por duas irmãs|sua canção mais conhecida fala de dias ensolarados`,
  'Filme ou série': `Harry Potter|cresceu sem saber por que sua infância era tão diferente|uma carta recebida no aniversário muda seus planos
Homem-Aranha|um jovem fotógrafo de Nova York precisa conciliar estudos, trabalho e uma vida dupla|uma tragédia familiar dá sentido à frase sobre grandes responsabilidades
Batman|uma mansão antiga e um mordomo fazem parte de sua vida marcada por uma perda na infância|o símbolo escolhido para a cidade aparece no céu noturno
Superman|uma cápsula de outro mundo foi encontrada por um casal numa região rural do Kansas|seu nome de nascimento não é o que usa entre humanos
Mulher-Maravilha|a ilha de Themyscira faz parte de sua origem|sua primeira aparição em quadrinhos foi em 1941
Darth Vader|antes de usar esse título, teve outra identidade importante na saga|um duelo num corredor marcou a estreia em ordem de lançamento
Yoda|sua espécie nunca recebeu um nome oficial nos filmes|a maneira de organizar as frases costuma colocar o verbo no início
Indiana Jones|um professor universitário leva uma vida bem diferente nas férias|o chapéu de feltro aparece desde o primeiro filme, lançado em 1981
James Bond|o código 007 aparece nos romances de Ian Fleming|as produções costumam trocar o ator principal sem trocar o personagem
E.T.|a amizade central do filme começa quando um menino encontra alguém escondido em casa|a trilha sonora foi composta por John Williams
Jack Sparrow|sua bússola aponta para aquilo que quem a carrega mais deseja|o personagem apareceu pela primeira vez numa atração de parque temático adaptada ao cinema
Mary Poppins|uma mudança de vento anuncia sua chegada à casa dos Banks|o filme de 1964 mistura atores com sequências animadas
Chaves|o personagem foi criado e interpretado por Roberto Gómez Bolaños|a produção original começou no México na década de 1970
Chapolin|Roberto Gómez Bolaños criou um herói que costuma duvidar da própria coragem|a frase “não contavam com minha astúcia” virou bordão
Hulk|um experimento com radiação gama transforma a vida de Bruce Banner|a intensidade da transformação acompanha as emoções do personagem
Homem de Ferro|a primeira aventura do personagem no cinema inaugurou uma franquia compartilhada em 2008|seu alter ego é Tony Stark
Rocky Balboa|a ideia do roteiro surgiu depois de uma luta de boxe televisionada em 1975|a música de treinamento acompanha uma subida de escadaria na Filadélfia
Frankenstein|Mary Shelley publicou a obra original em 1818|o nome pertence ao cientista que dá vida a uma criatura
Drácula|o romance de Bram Stoker saiu em 1897|a história epistolar reúne cartas, diários e recortes de jornal
Sherlock Holmes|Arthur Conan Doyle apresentou o personagem numa novela de 1887|seu endereço londrino fictício fica na Baker Street`,
  'Celebridade': `Pelé|nasceu em Três Corações, Minas Gerais|foi o único jogador a vencer três Copas do Mundo como atleta
Ayrton Senna|conquistou três títulos mundiais de Fórmula 1|sua primeira vitória na categoria aconteceu em Portugal, em 1985
Marta|recebeu seis vezes o prêmio de melhor jogadora do mundo da FIFA|cresceu em Dois Riachos, no interior de Alagoas
Neymar|surgiu nas categorias de base do Santos|participou da conquista olímpica brasileira de futebol em 2016
Lionel Messi|passou muitos anos no Barcelona antes de atuar em outros clubes|em 2022, capitaneou a seleção campeã mundial
Cristiano Ronaldo|sua carreira profissional começou no Sporting, em Lisboa|tornou-se o primeiro a marcar em cinco edições de Copa do Mundo
Usain Bolt|estabeleceu recordes mundiais nos 100 e 200 metros em Berlim|seu gesto de comemoração imita um arqueiro
Silvio Santos|começou a trabalhar como locutor de rádio ainda jovem|seu programa de auditório atravessou décadas na televisão brasileira
Xuxa|apresentou programas infantis de grande audiência nos anos 1980 e 1990|antes da televisão, trabalhou como modelo
Faustão|ficou conhecido por bordões como “ô loco, meu”|apresentou por décadas um programa dominical de auditório
Ivete Sangalo|ganhou projeção nacional como vocalista da Banda Eva|sua carreira solo ficou fortemente ligada ao carnaval de Salvador
Roberto Carlos|iniciou a carreira na Jovem Guarda|grava especiais de fim de ano exibidos pela televisão brasileira
Anitta|o videoclipe de “Show das Poderosas” ampliou sua projeção nacional|já lançou trabalhos em português, espanhol e inglês
Michael Jackson|o álbum Thriller tornou-se um dos mais vendidos da história|sua apresentação no especial Motown 25 popularizou um passo para trás
Elvis Presley|gravou na Sun Records antes de alcançar fama mundial|sua casa em Memphis recebe visitantes do mundo inteiro
Shakira|nasceu em Barranquilla, na Colômbia|mistura referências árabes e latinas em parte de sua música e dança
Gisele Bündchen|cresceu em Horizontina, no Rio Grande do Sul|foi uma das modelos mais requisitadas nas passarelas internacionais dos anos 2000
Charlie Chaplin|seu personagem mais famoso surgiu na era do cinema mudo|compôs a música de “Smile” décadas depois de sua estreia
Fernanda Montenegro|foi a primeira atriz latino-americana indicada ao Oscar de melhor atriz|sua carreira inclui teatro, televisão e cinema
Maurício de Sousa|começou a publicar tiras de jornal em 1959|muitos personagens de seus quadrinhos foram inspirados em pessoas da família`,
  'Animal': `Elefante|vive em grupos familiares liderados por fêmeas experientes|pode reconhecer chamados de parentes a grandes distâncias
Girafa|cada indivíduo tem um desenho de manchas próprio|seu coração precisa impulsionar sangue por um longo pescoço
Leão|os grupos costumam reunir fêmeas aparentadas e seus filhotes|os machos podem formar alianças para disputar território
Pinguim|algumas espécies percorrem longas distâncias no oceano antes de voltar à colônia|o cuidado dos ovos pode ser dividido entre os pais
Canguru|a cria nasce muito pequena e continua o desenvolvimento protegida junto ao corpo materno|é nativo da Austrália e de ilhas próximas
Golfinho|usa sons e ecos para se orientar debaixo d'água|algumas espécies vivem em grupos sociais complexos
Tubarão|seu esqueleto é formado principalmente por cartilagem|algumas espécies precisam nadar continuamente para manter água passando pelas brânquias
Cavalo|a domesticação acompanha sociedades humanas há milhares de anos|seu campo de visão é amplo por causa da posição lateral dos olhos
Vaca|rumina o alimento em várias etapas|cada animal tem um padrão próprio no focinho
Galinha|a hierarquia do grupo ficou conhecida como “ordem de bicadas”|seu ancestral doméstico é uma ave do sudeste asiático
Coruja|a disposição das penas do rosto ajuda a direcionar sons|muitas espécies voam quase sem ruído
Abelha|a dança de uma operária pode indicar a direção de uma fonte de alimento|a colônia depende de diferentes castas e tarefas
Tartaruga|algumas espécies conseguem viver por muitas décadas|a estrutura óssea do casco está ligada às costelas
Macaco|muitas espécies vivem em grupos com relações sociais elaboradas|o uso de ferramentas foi observado em algumas populações
Cobra|a língua bifurcada coleta partículas do ambiente|algumas espécies percebem calor emitido por animais próximos
Sapo|sua pele participa da respiração e precisa permanecer úmida|o ciclo de vida costuma incluir uma fase aquática
Panda|vive em regiões montanhosas da China|apesar da dieta baseada em bambu, pertence à ordem dos carnívoros
Zebra|as listras variam entre indivíduos e podem ajudar a confundir insetos|vive em grupos nas savanas africanas
Morcego|usa ecolocalização em muitas espécies para localizar obstáculos|é o único grupo de mamíferos capaz de voo ativo
Polvo|seus neurônios estão distribuídos também pelos braços|pode alterar a cor e a textura da pele para se camuflar`,
  'Objeto': `Guarda-chuva|uma armação articulada sustenta uma cobertura de tecido|alguns modelos antigos eram revestidos com óleo para repelir água
Escova de dentes|as primeiras versões modernas surgiram na Europa no século XVIII|o cabo atual costuma ser feito de plástico e as cerdas de material sintético
Geladeira|seu ciclo de refrigeração transporta calor de dentro para fora|o eletrodoméstico doméstico se popularizou no século XX
Relógio|mecanismos antigos usavam água, areia ou pesos para medir a passagem do tempo|modelos de pulso ganharam popularidade durante a Primeira Guerra Mundial
Óculos|lentes convexas foram usadas primeiro para auxiliar a leitura|a armação mantém duas lentes alinhadas diante dos olhos
Chave|o formato dos recortes precisa combinar com um mecanismo específico|alguns modelos antigos de metal eram grandes e ornamentados
Travesseiro|em algumas culturas antigas, era feito de pedra ou madeira|a altura e a firmeza variam conforme a posição de descanso
Controle remoto|os primeiros modelos domésticos usavam luz visível ou ultrassom|a maioria dos atuais transmite comandos por infravermelho
Tesoura|duas lâminas articuladas se cruzam em torno de um eixo|há versões para destros, canhotos e usos especializados
Lápis|um depósito de grafite fica protegido por madeira ou material composto|a graduação indica diferenças de dureza e intensidade do traço
Mochila|alças distribuem o peso sobre os ombros|algumas versões têm estrutura rígida para caminhadas longas
Ventilador|pás giratórias movimentam o ar sem necessariamente alterar sua temperatura|os primeiros modelos elétricos domésticos surgiram no fim do século XIX
Panela|o formato e o material influenciam como o calor se espalha|há modelos feitos de ferro, cobre, alumínio e cerâmica
Espelho|uma camada refletora costuma ser aplicada na parte posterior de uma placa transparente|o vidro plano tornou sua fabricação mais prática
Vassoura|feixes de fibras ou filamentos são presos a um cabo|há modelos tradicionais feitos com piaçava no Brasil
Telefone celular|a primeira chamada feita com um aparelho portátil ocorreu em 1973|as redes atuais permitem alternar entre antenas enquanto a pessoa se desloca
Sofá|o móvel ganhou esse nome a partir de uma palavra árabe|modelos modulares podem ser reorganizados conforme o espaço
Vela|um pavio conduz combustível líquido até a chama|o uso como fonte de luz antecede a iluminação elétrica
Martelo|a cabeça costuma combinar uma face de impacto com outra ferramenta|a massa e o comprimento do cabo mudam o controle do golpe
Bola|a forma esférica permite rolamento em várias direções|materiais e pressões variam conforme a modalidade`,
  'Profissão': `Médico|a formação inclui residência e registro profissional|em hospitais, muitas equipes organizam o trabalho em plantões
Dentista|a prática clínica exige registro no conselho regional|instrumentos de rotação e espelhos pequenos fazem parte do consultório
Professor|planeja atividades considerando diferentes ritmos de aprendizagem|avaliações podem ocorrer por projetos, conversas e exercícios
Bombeiro|treina resgates em altura, espaços confinados e acidentes rodoviários|roupas especiais protegem contra calor, fumaça e materiais perigosos
Policial|a atuação varia entre policiamento comunitário, investigação e trânsito|no Brasil, diferentes corporações têm atribuições próprias
Padeiro|fermentação e temperatura alteram textura e sabor das massas|o trabalho costuma começar antes de a cidade acordar
Cozinheiro|organiza ingredientes e etapas para servir vários pratos no tempo certo|em cozinhas profissionais, a equipe trabalha por estações
Piloto de avião|treina em simuladores para lidar com falhas e mudanças de clima|a cabine segue listas de verificação antes de cada etapa
Motorista de ônibus|precisa conhecer itinerários, horários e regras de segurança|em viagens longas, a jornada é organizada com pausas obrigatórias
Carteiro|as rotas são separadas por regiões e sequências de entrega|o serviço postal brasileiro começou no período colonial
Veterinário|a formação abrange espécies com anatomias e necessidades diferentes|pode atuar em clínica, inspeção de alimentos ou conservação
Astronauta|a preparação inclui simulações de ausência de gravidade|missões podem exigir meses de treinamento antes do lançamento
Agricultor|acompanha solo, clima e época de plantio ao longo do ano|em muitas regiões, alterna culturas para preservar a terra
Pedreiro|interpreta medidas e prumo para manter uma construção alinhada|o trabalho combina ferramentas manuais com materiais de obra
Cabeleireiro|técnicas de corte consideram textura, formato e preferência da pessoa|alguns profissionais se especializam em coloração ou penteados
Palhaço|improvisa a partir de gestos, ritmo e interação com a plateia|a tradição circense reúne personagens de estilos diferentes
Juiz de futebol|atua em equipe com assistentes e árbitros de vídeo|as decisões seguem regras publicadas pela IFAB
Jornalista|confere fontes e contexto antes de publicar uma informação|pode trabalhar em redação, rádio, televisão ou mídia digital
Mecânico|usa diagnóstico e ferramentas para localizar falhas em sistemas|a especialização pode ser em motores, freios ou eletrônica automotiva
Jardineiro|considera luz, drenagem e estação ao escolher onde plantar|podas regulares ajudam algumas espécies a crescer com saúde`,
  'Personagem histórico': `Santos Dumont|nasceu em uma fazenda de café em Minas Gerais|viveu parte da vida adulta em Paris e costumava desenhar suas próprias soluções
Dom Pedro I|nasceu em Lisboa e viveu no Brasil desde a infância|também foi o primeiro imperador do Brasil e rei de Portugal por breve período
Dom Pedro II|falava várias línguas e mantinha interesse por ciência|seu reinado durou quase cinco décadas
Princesa Isabel|exerceu a regência do país em três ocasiões|assinou a lei que aboliu legalmente a escravidão em 1888
Tiradentes|trabalhou como dentista prático, tropeiro e militar|foi executado no Rio de Janeiro após a repressão à Inconfidência Mineira
Zumbi dos Palmares|sua trajetória está ligada à resistência no Nordeste colonial|a data de sua morte é lembrada no Brasil como Dia da Consciência Negra
Albert Einstein|publicou trabalhos decisivos em 1905, seu “ano miraculoso”|recebeu o Nobel de Física por explicar o efeito fotoelétrico
Isaac Newton|formulou leis que marcaram a física clássica|também dedicou estudos à óptica e à matemática
Leonardo da Vinci|cadernos preservados mostram projetos de máquinas que não chegaram a ser construídas|sua oficina produziu obras em Milão e Florença
Cleópatra|foi a última governante ativa da dinastia ptolemaica|falava várias línguas e buscou alianças com líderes romanos
Napoleão Bonaparte|sua campanha no Egito incluiu estudiosos e artistas|o código civil associado a seu governo influenciou legislações posteriores
Cristóvão Colombo|fez quatro viagens pelo Atlântico a serviço da Coroa espanhola|morreu acreditando ter chegado às proximidades da Ásia
Pedro Álvares Cabral|a expedição que comandou partiu de Lisboa em 1500|depois de passar pela costa do atual Brasil, seguiu para a Índia
Marie Curie|foi a primeira mulher a receber um Nobel|conquistou prêmios em duas áreas científicas diferentes
Mahatma Gandhi|estudou direito em Londres e trabalhou por anos na África do Sul|seus protestos influenciaram movimentos de direitos civis em outros países
Júlio César|suas campanhas na Gália foram registradas em comentários escritos por ele|cruzou o Rubicão antes de uma guerra civil romana
William Shakespeare|trabalhou com a companhia teatral Lord Chamberlain's Men|muitas expressões do inglês moderno foram popularizadas por suas peças
Ludwig van Beethoven|compôs nove sinfonias e várias sonatas para piano|continuou criando música mesmo com a audição cada vez mais comprometida
Galileu Galilei|suas observações incluíram luas orbitando Júpiter|um tribunal da Inquisição o obrigou a retratar parte de suas conclusões
Anita Garibaldi|participou da Revolução Farroupilha e de campanhas na Itália|é lembrada como figura importante em movimentos republicanos do século XIX`,
};

const IDENTITIES = Object.entries(BANCO).flatMap(([category, texto]) =>
  texto.split('\n').map((linha) => {
    const [name, ...traits] = linha.split('|');
    return { name, category, hint: `Categoria: ${category}. ${traits.join('; ')}.` };
  })
);

function validateIdentities(identities = IDENTITIES) {
  const problems = [];
  const names = new Set();
  const categories = new Set();
  const normalizeName = (name) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
  for (const [index, identity] of identities.entries()) {
    const name = identity && typeof identity.name === 'string' ? identity.name.trim() : '';
    const hint = identity && typeof identity.hint === 'string' ? identity.hint.trim() : '';
    if (!name) problems.push(`identity ${index + 1}: empty name`);
    else if (names.has(normalizeName(name))) problems.push(`identity ${index + 1}: duplicate name "${identity.name}"`);
    else names.add(normalizeName(name));
    if (!identity || typeof identity.category !== 'string' || !identity.category.trim()) problems.push(`identity ${index + 1}: empty category`);
    else categories.add(identity.category);
    if (!hint) problems.push(`identity ${index + 1}: empty hint`);
    else if (name && hint.toLocaleLowerCase('pt-BR').includes(name.toLocaleLowerCase('pt-BR'))) {
      problems.push(`identity ${index + 1}: hint contains identity name "${name}"`);
    }
  }
  if (identities.length !== 140) problems.push(`expected 140 identities, found ${identities.length}`);
  if (categories.size !== 7) problems.push(`expected 7 categories, found ${categories.size}`);
  return problems;
}

module.exports = { IDENTITIES, validateIdentities };
