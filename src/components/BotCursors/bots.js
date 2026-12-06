/* The simulated visitors and what they say. Targets are elements marked with
   `data-bot="<key>"`; a key may carry a detail after a colon
   ("project:Hub3D"), which lets a line be written for one specific item. */

export const BOTS = [
  { id: 'recruiter', name: 'recrutadora.exe', color: 'var(--bot-1)' },
  { id: 'lead', name: 'tech_lead', color: 'var(--bot-2)' },
  { id: 'dev', name: 'dev_curioso', color: 'var(--bot-3)' },
  { id: 'client', name: 'cliente_3d', color: 'var(--bot-4)' },
];

export const COMMENTS = {
  default: ['interessante 🤔', 'hmm, anotado', 'curti isso'],
  hero: ['oi, Vitor 👋', 'esse ponto laranja 👌', 'nome forte, hein'],
  'hero-card': ['foto de crachá 😎', 'ID VL-2023, oficial'],
  cv: ['baixando o CV 📄', 'vou mandar pro time', 'CV salvo ✓'],
  github: ['bora ver os repos', 'commits em dia?'],
  linkedin: ['conexão enviada ✓', 'vou te chamar lá'],
  project: ['quero ver o código', 'sistema em produção 👀', 'stack bem escolhida'],
  'project:Hub3D': ['ERP pra impressão 3D? curti', 'kanban de produção 🔥', 'preço por custo real, chique'],
  'project:AnomalyDetect': ['ML + LLM no TCC 👀', 'WebSocket em tempo real, boa', 'detecção em 2 camadas, hein'],
  skills: ['Golang e Python, combo bom', 'arrastei o Golang 😅', '6 bancos de dados?!'],
  experience: ['de estagiário a pleno 📈', 'agente que conserta ETL? 🤖', 'web scraping raiz'],
  education: ['Ciência da Computação ✓', 'técnico + bacharel, boa base'],
  contact: ['vou mandar um email', 'copiando o endereço…', 'bora conversar 🤝'],
};

/**
 * Whether the bots start hidden. `stored` is the visitor's own choice from the
 * presence pill ('1' = ocultar, '0' = mostrar, null = never chose). Without a
 * choice they show, unless the OS asks for less motion — then they wait for
 * a click on "mostrar".
 */
export const startsHidden = (stored, reduced) => stored === '1' || (stored !== '0' && reduced);

export const commentFor = (key, random = Math.random) => {
  const lines = COMMENTS[key] ?? COMMENTS[key.split(':')[0]] ?? COMMENTS.default;
  return lines[Math.floor(random() * lines.length)];
};
