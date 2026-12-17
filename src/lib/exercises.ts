export type MuscleGroup =
  | "peito"
  | "costas"
  | "pernas"
  | "ombros"
  | "biceps"
  | "triceps"
  | "abdomen"
  | "cardio";

export const GROUP_LABELS: Record<MuscleGroup, string> = {
  peito: "Peito",
  costas: "Costas",
  pernas: "Pernas",
  ombros: "Ombros",
  biceps: "Bíceps",
  triceps: "Tríceps",
  abdomen: "Abdômen",
  cardio: "Cardio",
};

export type Exercise = {
  slug: string;
  name: string;
  group: MuscleGroup;
  muscles: string[];
  equipment: string;
  steps: string[];
  alternatives: string[];
};

const ex = (
  slug: string,
  name: string,
  group: MuscleGroup,
  muscles: string[],
  equipment: string,
  steps: string[],
  alternatives: string[],
): Exercise => ({ slug, name, group, muscles, equipment, steps, alternatives });

export const EXERCISES: Exercise[] = [
  ex("supino-reto", "Supino reto com barra", "peito", ["Peitoral maior", "Tríceps", "Deltoide anterior"], "Barra e banco", [
    "Deite com os olhos abaixo da barra, pés firmes no chão e escápulas juntas.",
    "Desça a barra com controle até a linha do peito, cotovelos a cerca de 45° do tronco.",
    "Empurre até estender os braços sem tirar os ombros do banco.",
  ], ["supino-inclinado-halteres", "flexao", "crucifixo-maquina"]),
  ex("supino-inclinado-halteres", "Supino inclinado com halteres", "peito", ["Peitoral superior", "Deltoide anterior", "Tríceps"], "Halteres e banco inclinado", [
    "Ajuste o banco entre 30° e 45° e apoie os halteres na altura do peito.",
    "Empurre para cima aproximando os halteres sem batê-los.",
    "Desça devagar até sentir o peito alongar, mantendo os punhos firmes.",
  ], ["supino-reto", "flexao", "crossover"]),
  ex("crucifixo-maquina", "Crucifixo na máquina (peck deck)", "peito", ["Peitoral maior"], "Máquina", [
    "Sente com as costas apoiadas e os cotovelos levemente flexionados.",
    "Feche os braços à frente do peito contraindo por um segundo.",
    "Volte devagar sem deixar o peso bater.",
  ], ["crossover", "supino-inclinado-halteres", "flexao"]),
  ex("crossover", "Crossover na polia", "peito", ["Peitoral maior", "Deltoide anterior"], "Polias", [
    "Dê um passo à frente com o tronco levemente inclinado.",
    "Puxe as alças em arco até as mãos se encontrarem à frente do quadril.",
    "Abra os braços com controle, sem perder a postura.",
  ], ["crucifixo-maquina", "flexao", "supino-inclinado-halteres"]),
  ex("flexao", "Flexão de braço", "peito", ["Peitoral maior", "Tríceps", "Core"], "Peso do corpo", [
    "Mãos um pouco mais abertas que os ombros, corpo reto da cabeça aos pés.",
    "Desça até o peito quase tocar o chão.",
    "Empurre o chão mantendo o abdômen contraído.",
  ], ["supino-reto", "supino-inclinado-halteres", "crucifixo-maquina"]),
  ex("puxada-frontal", "Puxada frontal na polia", "costas", ["Dorsal", "Bíceps", "Romboides"], "Polia alta", [
    "Segure a barra um pouco além da largura dos ombros e trave as coxas.",
    "Puxe até a parte alta do peito levando os cotovelos para baixo.",
    "Suba com controle até os braços quase estenderem.",
  ], ["barra-fixa", "remada-baixa", "remada-unilateral-halter"]),
  ex("barra-fixa", "Barra fixa", "costas", ["Dorsal", "Bíceps", "Core"], "Barra fixa", [
    "Pendure-se com pegada pronada e ombros ativos.",
    "Puxe o corpo até o queixo passar da barra.",
    "Desça devagar até estender os braços.",
  ], ["puxada-frontal", "remada-curvada", "remada-baixa"]),
  ex("remada-curvada", "Remada curvada com barra", "costas", ["Dorsal", "Romboides", "Lombar"], "Barra", [
    "Incline o tronco com a coluna neutra e os joelhos levemente flexionados.",
    "Puxe a barra em direção ao umbigo, cotovelos próximos ao corpo.",
    "Desça com controle sem arredondar as costas.",
  ], ["remada-cavalinho", "remada-unilateral-halter", "remada-baixa"]),
  ex("remada-baixa", "Remada baixa na polia", "costas", ["Dorsal", "Romboides", "Bíceps"], "Polia baixa", [
    "Sente com o tronco ereto e os joelhos levemente flexionados.",
    "Puxe o triângulo até o abdômen juntando as escápulas.",
    "Estenda os braços devagar sem inclinar o tronco à frente.",
  ], ["remada-curvada", "remada-unilateral-halter", "remada-cavalinho"]),
  ex("remada-cavalinho", "Remada cavalinho (barra T)", "costas", ["Dorsal", "Romboides", "Trapézio médio"], "Máquina ou barra T", [
    "Apoie o peito no suporte ou incline o tronco com a coluna neutra.",
    "Puxe as alças em direção ao abdômen contraindo as costas.",
    "Desça com controle até alongar os dorsais.",
  ], ["remada-curvada", "remada-unilateral-halter", "remada-baixa"]),
  ex("remada-unilateral-halter", "Remada unilateral com halter", "costas", ["Dorsal", "Romboides", "Bíceps"], "Halter e banco", [
    "Apoie um joelho e a mão no banco, costas paralelas ao chão.",
    "Puxe o halter em direção ao quadril.",
    "Desça até o braço estender, sem girar o tronco.",
  ], ["remada-curvada", "remada-baixa", "remada-cavalinho"]),
  ex("agachamento-livre", "Agachamento livre", "pernas", ["Quadríceps", "Glúteos", "Posterior de coxa"], "Barra", [
    "Barra apoiada no trapézio, pés na largura dos ombros.",
    "Desça levando o quadril para trás e os joelhos na direção dos pés.",
    "Suba empurrando o chão, com o tronco firme.",
  ], ["leg-press", "agachamento-goblet", "afundo"]),
  ex("agachamento-goblet", "Agachamento goblet", "pernas", ["Quadríceps", "Glúteos", "Core"], "Halter ou kettlebell", [
    "Segure o peso junto ao peito, cotovelos apontando para baixo.",
    "Agache mantendo o tronco ereto e os calcanhares no chão.",
    "Suba contraindo os glúteos.",
  ], ["agachamento-livre", "leg-press", "afundo"]),
  ex("leg-press", "Leg press 45°", "pernas", ["Quadríceps", "Glúteos"], "Máquina", [
    "Apoie os pés na plataforma na largura dos ombros.",
    "Desça até os joelhos formarem cerca de 90°, sem tirar a lombar do encosto.",
    "Empurre sem travar os joelhos no final.",
  ], ["agachamento-livre", "agachamento-goblet", "afundo"]),
  ex("cadeira-extensora", "Cadeira extensora", "pernas", ["Quadríceps"], "Máquina", [
    "Ajuste o encosto para o joelho alinhar com o eixo da máquina.",
    "Estenda as pernas e segure um segundo no topo.",
    "Desça devagar.",
  ], ["agachamento-goblet", "afundo", "leg-press"]),
  ex("mesa-flexora", "Mesa flexora", "pernas", ["Posterior de coxa"], "Máquina", [
    "Deite com o apoio logo acima dos calcanhares.",
    "Flexione os joelhos trazendo o apoio em direção aos glúteos.",
    "Volte com controle sem tirar o quadril do banco.",
  ], ["stiff", "afundo", "agachamento-goblet"]),
  ex("stiff", "Stiff com barra", "pernas", ["Posterior de coxa", "Glúteos", "Lombar"], "Barra ou halteres", [
    "Em pé, joelhos levemente flexionados e coluna neutra.",
    "Desça a barra rente às pernas levando o quadril para trás.",
    "Suba contraindo glúteos e posteriores.",
  ], ["mesa-flexora", "afundo", "agachamento-goblet"]),
  ex("afundo", "Afundo com halteres", "pernas", ["Quadríceps", "Glúteos"], "Halteres", [
    "Dê um passo largo à frente com o tronco ereto.",
    "Desça até o joelho de trás quase tocar o chão.",
    "Empurre com a perna da frente para voltar.",
  ], ["agachamento-goblet", "leg-press", "agachamento-livre"]),
  ex("elevacao-panturrilha", "Elevação de panturrilha", "pernas", ["Gastrocnêmio", "Sóleo"], "Máquina ou degrau", [
    "Apoie a ponta dos pés na borda com os calcanhares livres.",
    "Suba o máximo que conseguir e segure um segundo.",
    "Desça alongando bem a panturrilha.",
  ], ["leg-press", "afundo"]),
  ex("desenvolvimento-halteres", "Desenvolvimento com halteres", "ombros", ["Deltoides", "Tríceps"], "Halteres", [
    "Sentado, halteres na altura das orelhas e cotovelos sob os punhos.",
    "Empurre para cima até quase estender os braços.",
    "Desça com controle até a linha das orelhas.",
  ], ["elevacao-lateral", "flexao", "face-pull"]),
  ex("elevacao-lateral", "Elevação lateral", "ombros", ["Deltoide lateral"], "Halteres", [
    "Em pé, halteres ao lado do corpo e cotovelos levemente flexionados.",
    "Eleve os braços até a altura dos ombros.",
    "Desça devagar, sem balançar o tronco.",
  ], ["desenvolvimento-halteres", "face-pull"]),
  ex("face-pull", "Face pull na polia", "ombros", ["Deltoide posterior", "Trapézio", "Manguito rotador"], "Polia com corda", [
    "Ajuste a polia na altura do rosto e segure a corda com as duas mãos.",
    "Puxe em direção ao rosto abrindo os cotovelos.",
    "Volte com controle mantendo os ombros para baixo.",
  ], ["elevacao-lateral", "remada-unilateral-halter"]),
  ex("rosca-direta", "Rosca direta com barra", "biceps", ["Bíceps", "Braquial"], "Barra", [
    "Em pé, cotovelos colados ao corpo e pegada supinada.",
    "Flexione os cotovelos até a barra chegar perto dos ombros.",
    "Desça devagar sem balançar o tronco.",
  ], ["rosca-alternada", "rosca-martelo"]),
  ex("rosca-alternada", "Rosca alternada com halteres", "biceps", ["Bíceps"], "Halteres", [
    "Em pé ou sentado, halteres ao lado do corpo.",
    "Suba um braço de cada vez girando a palma para cima.",
    "Desça com controle e troque o lado.",
  ], ["rosca-direta", "rosca-martelo"]),
  ex("rosca-martelo", "Rosca martelo", "biceps", ["Braquial", "Braquiorradial", "Bíceps"], "Halteres", [
    "Segure os halteres com as palmas voltadas uma para a outra.",
    "Flexione os cotovelos sem girar os punhos.",
    "Desça devagar.",
  ], ["rosca-alternada", "rosca-direta"]),
  ex("triceps-pulley", "Tríceps na polia", "triceps", ["Tríceps"], "Polia alta", [
    "Cotovelos colados ao corpo e tronco levemente inclinado.",
    "Empurre a barra para baixo até estender os braços.",
    "Volte até os antebraços ficarem paralelos ao chão.",
  ], ["triceps-testa", "mergulho-banco", "flexao"]),
  ex("triceps-testa", "Tríceps testa", "triceps", ["Tríceps"], "Barra W ou halteres", [
    "Deitado, braços estendidos acima do peito.",
    "Flexione os cotovelos levando a barra em direção à testa.",
    "Estenda os braços sem abrir os cotovelos.",
  ], ["triceps-pulley", "mergulho-banco"]),
  ex("mergulho-banco", "Mergulho no banco", "triceps", ["Tríceps", "Peitoral"], "Banco", [
    "Apoie as mãos no banco atrás do corpo, pernas à frente.",
    "Desça flexionando os cotovelos até cerca de 90°.",
    "Empurre até estender os braços.",
  ], ["triceps-pulley", "triceps-testa", "flexao"]),
  ex("prancha", "Prancha abdominal", "abdomen", ["Core", "Transverso do abdômen"], "Peso do corpo", [
    "Apoie antebraços e pontas dos pés no chão.",
    "Mantenha o corpo reto, abdômen e glúteos contraídos.",
    "Respire normalmente e segure pelo tempo indicado.",
  ], ["abdominal-crunch"]),
  ex("abdominal-crunch", "Abdominal crunch", "abdomen", ["Reto abdominal"], "Peso do corpo", [
    "Deitado, joelhos flexionados e mãos ao lado da cabeça.",
    "Eleve os ombros do chão contraindo o abdômen.",
    "Desça devagar sem puxar o pescoço.",
  ], ["prancha"]),
  ex("esteira-hiit", "Esteira intervalada", "cardio", ["Sistema cardiovascular", "Pernas"], "Esteira", [
    "Aqueça por 3 minutos em ritmo leve.",
    "Alterne 1 minuto forte com 1 minuto leve.",
    "Termine com 2 minutos de caminhada.",
  ], ["bicicleta", "burpee"]),
  ex("bicicleta", "Bicicleta ergométrica", "cardio", ["Sistema cardiovascular", "Quadríceps"], "Bicicleta", [
    "Ajuste o banco para o joelho ficar levemente flexionado embaixo.",
    "Pedale em ritmo constante e moderado.",
    "Mantenha o tronco estável e os ombros relaxados.",
  ], ["esteira-hiit", "burpee"]),
  ex("burpee", "Burpee", "cardio", ["Corpo inteiro", "Sistema cardiovascular"], "Peso do corpo", [
    "Agache e apoie as mãos no chão.",
    "Leve os pés para trás até a posição de prancha e volte.",
    "Salte estendendo o corpo e repita.",
  ], ["esteira-hiit", "bicicleta"]),
];

const BY_SLUG = new Map(EXERCISES.map((e) => [e.slug, e]));

export function getExercise(slug: string): Exercise | undefined {
  return BY_SLUG.get(slug);
}

export function videoSearchUrl(name: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} execução correta`)}`;
}
