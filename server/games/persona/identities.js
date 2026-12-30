'use strict';
// Público geral. Formato: "Nome|característica|característica". Nenhuma dica pode conter o nome.
const BANCO = {
  'Desenho ou animação': `Mickey Mouse|criado nos anos 1920|usa luvas brancas
Pato Donald|fala de um jeito difícil de entender|veste roupa de marinheiro
Bob Esponja|mora no fundo do mar|trabalha fritando hambúrgueres
Homer Simpson|adora rosquinhas|é pai de três filhos
Scooby-Doo|ajuda a resolver mistérios|é um cachorro medroso
Pernalonga|vive com uma cenoura na mão|é muito esperto
Shrek|mora num pântano|é grande e verde
Elsa|é uma rainha|controla o gelo
Simba|cresceu na savana|é filho de um rei
Buzz Lightyear|é um brinquedo|acredita ser patrulheiro espacial
Mônica|é dentuça e forte|anda com um coelho de pelúcia
Cebolinha|troca uma letra quando fala|vive fazendo planos
Peppa Pig|adora pular em poças de lama|é um desenho para crianças pequenas
Tom|é um gato|vive perseguindo um rato
Picapau|tem um topete vermelho|é famoso pela risada
Stitch|é um experimento alienígena azul|vive no Havaí
Nemo|é um peixe laranja com listras|se perdeu do pai
Minion|é amarelo|fala uma língua engraçada
Garfield|é um gato preguiçoso|adora lasanha
Olaf|é feito de neve|sonha com o verão`,
  'Filme ou série': `Harry Potter|estuda numa escola de magia|tem uma cicatriz na testa
Homem-Aranha|solta teias|é um herói que escala paredes
Batman|não tem superpoderes|protege sua cidade à noite
Superman|voa|veio de outro planeta
Mulher-Maravilha|é uma guerreira amazona|usa um laço mágico
Darth Vader|veste armadura preta|respira fazendo barulho
Yoda|é pequeno e verde|é um mestre muito sábio
Indiana Jones|usa chapéu e chicote|é arqueólogo aventureiro
James Bond|é um agente secreto|se veste com elegância
E.T.|quer telefonar para casa|veio do espaço
Jack Sparrow|é um pirata|usa lápis no olho
Mary Poppins|é uma babá mágica|voa com um guarda-chuva
Chaves|mora numa vila|se esconde num barril
Chapolin|é um herói atrapalhado|usa roupa vermelha e antenas
Hulk|fica verde quando se irrita|é extremamente forte
Homem de Ferro|usa uma armadura tecnológica|é um inventor rico
Rocky Balboa|é lutador de boxe|treina subindo escadarias
Frankenstein|foi criado em um laboratório|tem parafusos no pescoço
Drácula|dorme em um caixão|teme a luz do sol
Sherlock Holmes|é um detetive|observa detalhes que ninguém vê`,
  'Celebridade': `Pelé|esporte|brasileiro considerado rei do futebol
Ayrton Senna|esporte|piloto brasileiro de corridas
Marta|esporte|craque brasileira do futebol feminino
Neymar|esporte|atacante brasileiro
Lionel Messi|esporte|jogador argentino
Cristiano Ronaldo|esporte|jogador português
Usain Bolt|esporte|velocista jamaicano
Silvio Santos|televisão|apresentador e empresário brasileiro
Xuxa|televisão|apresentadora conhecida como rainha dos baixinhos
Faustão|televisão|apresentador de programas de domingo
Ivete Sangalo|música|cantora baiana
Roberto Carlos|música|cantor brasileiro chamado de rei
Anitta|música|cantora brasileira de sucesso internacional
Michael Jackson|música|ficou famoso pelo passo moonwalk
Elvis Presley|música|cantor chamado de rei do rock
Shakira|música|cantora colombiana
Gisele Bündchen|moda|modelo brasileira
Charlie Chaplin|cinema|ator do cinema mudo, de bengala e chapéu
Fernanda Montenegro|cinema|atriz brasileira indicada ao Oscar
Maurício de Sousa|quadrinhos|cartunista brasileiro criador de uma turma famosa`,
  'Animal': `Elefante|é muito grande|usa o nariz para pegar coisas
Girafa|vive na savana|tem o pescoço muito comprido
Leão|é um felino|o macho tem juba
Pinguim|é uma ave que não voa|vive em lugares frios
Canguru|pula|carrega o filhote numa bolsa
Golfinho|vive no mar|é um mamífero muito esperto
Tubarão|vive no mar|tem muitos dentes
Cavalo|pode ser montado|relincha
Vaca|vive na fazenda|produz leite
Galinha|bota ovos|cisca o chão
Coruja|é ativa à noite|gira muito a cabeça
Abelha|voa|produz mel
Tartaruga|anda devagar|carrega um casco
Macaco|sobe em árvores|é um primata
Cobra|rasteja|não tem patas
Sapo|pula|começa a vida na água
Panda|come bambu|é preto e branco
Zebra|parece um cavalo|tem listras
Morcego|é um mamífero que voa|dorme de cabeça para baixo
Polvo|vive no mar|tem oito braços`,
  'Objeto': `Guarda-chuva|se abre e fecha|protege do tempo
Escova de dentes|usa-se no banheiro|serve para higiene
Geladeira|fica na cozinha|conserva alimentos
Relógio|tem números|marca as horas
Óculos|usa-se no rosto|ajuda a enxergar
Chave|é pequena|abre portas
Travesseiro|fica na cama|apoia a cabeça
Controle remoto|cheio de botões|muda de canal
Tesoura|tem duas lâminas|serve para cortar
Lápis|é de madeira|serve para escrever
Mochila|vai nas costas|carrega coisas
Ventilador|tem hélices|refresca
Panela|vai ao fogo|serve para cozinhar
Espelho|reflete|fica muito no banheiro
Vassoura|tem cerdas|serve para limpar o chão
Telefone celular|cabe no bolso|faz chamadas e fotos
Sofá|fica na sala|serve para sentar
Vela|derrete|ilumina quando falta luz
Martelo|é uma ferramenta|bate pregos
Bola|é redonda|usada em vários esportes`,
  'Profissão': `Médico|área da saúde|atende pacientes
Dentista|área da saúde|cuida do sorriso
Professor|área da educação|ensina em sala
Bombeiro|emergências|apaga incêndios
Policial|segurança|usa farda
Padeiro|alimentação|começa a trabalhar muito cedo
Cozinheiro|alimentação|prepara refeições
Piloto de avião|transporte|trabalha nas alturas
Motorista de ônibus|transporte|segue um itinerário
Carteiro|serviços|entrega correspondências
Veterinário|saúde|cuida de bichos
Astronauta|ciência|viaja para o espaço
Agricultor|campo|planta e colhe
Pedreiro|construção|ergue paredes
Cabeleireiro|beleza|trabalha com tesoura
Palhaço|entretenimento|usa nariz vermelho
Juiz de futebol|esporte|usa apito e cartões
Jornalista|comunicação|apura notícias
Mecânico|oficina|conserta veículos
Jardineiro|natureza|cuida de plantas`,
  'Personagem histórico': `Santos Dumont|Brasil, começo do século 20|pioneiro da aviação
Dom Pedro I|Brasil, século 19|proclamou a independência
Dom Pedro II|Brasil, século 19|imperador de longa barba
Princesa Isabel|Brasil, século 19|assinou a Lei Áurea
Tiradentes|Brasil, século 18|mártir da Inconfidência
Zumbi dos Palmares|Brasil, século 17|líder de um quilombo
Albert Einstein|século 20|cientista da teoria da relatividade
Isaac Newton|séculos 17 e 18|estudou a gravidade
Leonardo da Vinci|Renascimento|pintor e inventor italiano
Cleópatra|Egito antigo|foi rainha
Napoleão Bonaparte|França, séculos 18 e 19|imperador e general
Cristóvão Colombo|século 15|navegou até a América
Pedro Álvares Cabral|século 15 e 16|navegador português que chegou ao Brasil
Marie Curie|séculos 19 e 20|cientista que estudou a radioatividade
Mahatma Gandhi|Índia, século 20|defendia a não violência
Júlio César|Roma antiga|líder político e militar
William Shakespeare|Inglaterra, séculos 16 e 17|escreveu peças de teatro
Ludwig van Beethoven|séculos 18 e 19|compositor que ficou surdo
Galileu Galilei|Itália, séculos 16 e 17|observou o céu com telescópio
Anita Garibaldi|Brasil e Itália, século 19|lutou em revoluções`,
};

const IDENTITIES = Object.entries(BANCO).flatMap(([category, texto]) =>
  texto.split('\n').map((linha) => {
    const [name, ...traits] = linha.split('|');
    return { name, category, hint: `Categoria: ${category}. ${traits.join('; ')}.` };
  })
);

module.exports = { IDENTITIES };
