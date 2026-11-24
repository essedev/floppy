// Strings of the landing page in both languages. The product name, the cask and the links
// come from brand.ts. The site describes the finished product (site/README.md); the landing
// speaks to the people who will use the disk, in their words: what they get, not how it is
// built. Technical words appear only where they help whoever sets it up (storage, server,
// licenses), and the detail lives in the docs. Its few numbers come from docs/ARCHITECTURE.md:
// change them there first, then here.

import { brand, type Lang } from '@/brand';

const { name } = brand;

/** A benefit with a short readout and the doc page that explains it. */
interface Benefit {
  title: string;
  text: string;
  readout: string;
  /** Docs path (without the language prefix) and the link's text. */
  more: { path: string; label: string };
}

/** One use case: who, what they do with it, why it fits. */
interface UseCase {
  title: string;
  who: string;
  text: string;
}

/** One step of how it works, in plain words. */
interface Step {
  title: string;
  text: string;
}

/** The four states the faceplate's LED can show. */
type LedState = 'ok' | 'dl' | 'err' | 'off';

/** Every string the landing shows, for one language. */
export interface LandingStrings {
  pageTitle: string;
  description: string;
  lead: string;
  installCta: string;
  docsCta: string;
  requirements: string;
  faceplate: {
    label: string;
    caption: string;
    /** What the faceplate prints under the LED when connected. */
    plateOk: string;
    /** Names of the LED states, for the legend. */
    states: Record<LedState, string>;
  };
  /** The teaser video: its accessible description and the line under it. */
  video: { label: string; caption: string };
  whoTitle: string;
  whoLead: string;
  benefits: [Benefit, Benefit, Benefit];
  usesTitle: string;
  usesLead: string;
  uses: UseCase[];
  notFitTitle: string;
  notFit: string[];
  howTitle: string;
  howLead: string;
  steps: [Step, Step, Step];
  howMore: string;
  costTitle: string;
  costLead: string;
  costReadout: string;
  costCompare: string;
  costHidden: string;
  costMore: string;
  openTitle: string;
  openSource: { title: string; text: string; readout: string; more: string };
  hosting: { title: string; text: string; readout: string; more: string };
  installTitle: string;
  installText: string;
  installCopy: string;
  installCopied: string;
  installRequirements: string[];
  installMore: string;
  linksTitle: string;
  links: { docs: string; how: string; costs: string; selfHosting: string; licenses: string; github: string };
  /** Link to the same page in the other language. */
  otherLanguage: string;
  /** The line at the foot of the page. */
  footer: string;
}

/** Landing strings by language. */
export const landing: Record<Lang, LandingStrings> = {
  en: {
    pageTitle: 'A shared disk for big files',
    description: `${name} is a shared disk for teams on Macs: the team's files show up in the Finder on every Mac, and only what you open takes space on yours. Made for video. Open source.`,
    lead: `The team's projects live in the cloud and show up on every Mac as a normal disk. Open a file and it is there: what you open stays on your Mac, everything else takes no space.`,
    installCta: 'Install',
    docsCta: 'How it works',
    requirements: 'For Macs with Apple Silicon · macOS 13 or later',
    faceplate: {
      label: `The ${name} faceplate: a slot that fills with what this Mac keeps, 48.2 of 100 GB, and a light for the state of the disk.`,
      caption: 'The app in the menu bar: the slot fills with what this Mac keeps, the light says what the disk is doing.',
      plateOk: 'CONNECTED',
      states: { ok: 'Connected', dl: 'Downloading', err: 'Unreachable', off: 'Off' },
    },
    video: {
      label: `A 25-second video: a team shares 3 TB of video but a Mac holds 512 GB; ${name} keeps the files in the team's cloud and on the Mac only the projects you open; a clip copied on one Mac shows up in the Finder of another 0.6 seconds later; the price is the storage, not the people.`,
      caption: '25 seconds, no sound.',
    },
    whoTitle: 'For teams on Macs that share big files',
    whoLead: 'Video, photos, design projects: work that is too big for every Mac to hold, and that everyone needs to open.',
    benefits: [
      {
        title: 'The same disk on every Mac',
        text: 'Everyone sees the same folders in the Finder. A file a colleague copies shows up on your Mac in under a second, no syncing, no sending links.',
        readout: 'New files in 0.6 s',
        more: { path: '/introduction/', label: 'What it does' },
      },
      {
        title: 'Space only for what you open',
        text: 'Projects stay in the cloud. When you open one, it stays on your Mac and opens at once next time; when your space runs low, the copies you used least make room by themselves.',
        readout: '3 TB on a 512 GB Mac',
        more: { path: '/how-it-works/', label: 'How the copies work' },
      },
      {
        title: 'Opens in the apps you use',
        text: 'CapCut, Final Cut and the Finder open files where they are, at the same place on every Mac. A video starts playing while it arrives.',
        readout: 'Nothing to download first',
        more: { path: '/how-it-works/#when-the-network-drops', label: 'Without internet, and together' },
      },
    ],
    usesTitle: 'What teams use it for',
    usesLead: 'Anything big that a team opens more often than it changes.',
    uses: [
      {
        title: 'Video editing',
        who: 'Editors, production teams',
        text: 'Cut in CapCut or Final Cut with the footage on the disk. A clip starts while it arrives and then stays on your Mac, so moving along the timeline stays smooth.',
      },
      {
        title: 'Photo shoots and libraries',
        who: 'Photographers, studios',
        text: 'Every shoot on the shared disk, the RAW files open from any Mac. Each person keeps their catalog, the photos are in one place.',
      },
      {
        title: 'Design, 3D and architecture',
        who: 'Design and architecture studios',
        text: 'Heavy project files, models, textures and renders, kept once for the whole team. Each person keeps on the Mac what they are working on.',
      },
      {
        title: 'A shared archive',
        who: 'Any team',
        text: 'Finished projects in one place everyone can open, instead of drives on a shelf or a cloud priced per person.',
      },
    ],
    notFitTitle: 'Where it does not fit',
    notFit: [
      'Thousands of tiny files saved at once, like code or app caches: each one takes a moment to save.',
      `Windows and Linux computers: ${name} is for Macs.`,
      'Working without internet: you can open what is already on your Mac, but not save.',
      'Permissions per folder: whoever has a disk sees all of it.',
    ],
    howTitle: 'How it works',
    howLead: `${name} runs quietly in the menu bar. Nobody on the team needs to know more than this.`,
    steps: [
      { title: 'The files live in the cloud', text: 'In storage your team chooses, one copy for everyone.' },
      { title: `${name} shows them in the Finder`, text: 'On every Mac, as one disk with the same folders.' },
      { title: 'What you open stays on your Mac', text: 'So it opens at once next time, and the rest takes no space.' },
    ],
    howMore: 'The details, for whoever sets it up',
    costTitle: 'Pay for the storage, not for the people',
    costLead: 'The files live in cloud storage your team picks. You pay for the space and one small server, however many people use the disk.',
    costReadout: '3 TB for a team of any size: about €40-55 a month',
    costCompare: 'Shared drives priced per person cost more with every colleague who joins. Here a new colleague costs nothing.',
    costHidden: 'What it does take is someone to set it up and keep an eye on it: worth it with more people, more data, or files that must stay on storage you control.',
    costMore: 'Costs, in detail',
    openTitle: 'Open source, on your own server',
    openSource: {
      title: 'Open source',
      text: 'The code is public and free to use. The app is MIT; the server is AGPL-3.0, so whoever offers a changed copy as a service shares the changes.',
      readout: 'MIT · AGPL-3.0',
      more: 'Licenses',
    },
    hosting: {
      title: 'On your own server',
      text: 'Whoever sets it up needs one server with Docker and any S3-compatible storage, and follows a guide from the empty machine to the first disk.',
      readout: 'Docker Compose · any S3 storage',
      more: 'Self-hosting guide',
    },
    installTitle: 'Install',
    installText: 'Paste this line in Terminal. Then sign in with the email your team invited, and the disk appears in the Finder.',
    installCopy: 'Copy',
    installCopied: 'Copied',
    installRequirements: [
      'A Mac with Apple Silicon, macOS 13 or later.',
      'Homebrew, the free installer for Mac apps: it asks for your password once, to install itself.',
      'About a minute and a half to the disk in the Finder.',
    ],
    installMore: 'The install, step by step',
    linksTitle: 'Read on',
    links: {
      docs: 'Introduction',
      how: 'How it works',
      costs: 'Costs',
      selfHosting: 'Self-hosting',
      licenses: 'Licenses',
      github: 'GitHub',
    },
    otherLanguage: 'Italiano',
    footer: `${name}: the app under MIT, the server under AGPL-3.0.`,
  },
  it: {
    pageTitle: 'Un disco condiviso per file grandi',
    description: `${name} è un disco condiviso per i gruppi che lavorano su Mac: i file del team compaiono nel Finder su ogni Mac, e sul tuo occupa spazio solo quello che apri. Pensato per il video. Open source.`,
    lead: `I progetti del team stanno nel cloud e su ogni Mac compaiono come un disco qualsiasi. Apri un file ed è lì: quello che apri resta sul Mac, il resto non occupa spazio.`,
    installCta: 'Installa',
    docsCta: 'Come funziona',
    requirements: 'Per Mac con Apple Silicon · macOS 13 o successivo',
    faceplate: {
      label: `Il frontale di ${name}: una fessura che si riempie con quello che il Mac tiene, 48,2 GB su 100, e una luce per lo stato del disco.`,
      caption: 'L’app nella barra dei menu: la fessura si riempie con quello che il Mac tiene, la luce dice cosa sta facendo il disco.',
      plateOk: 'COLLEGATO',
      states: { ok: 'Collegato', dl: 'Download', err: 'Non raggiungibile', off: 'Spento' },
    },
    video: {
      label: `Un video di 25 secondi: un team condivide 3 TB di video ma un Mac ne tiene 512 GB; ${name} lascia i file nel cloud del team e sul Mac solo i progetti che apri; una clip copiata su un Mac compare nel Finder di un altro dopo 0,6 secondi; si paga lo spazio, non le persone.`,
      caption: '25 secondi, senza audio.',
    },
    whoTitle: 'Per gruppi su Mac che condividono file grandi',
    whoLead: 'Video, foto, progetti di design: lavoro troppo grande perché ogni Mac lo tenga tutto, e che tutti devono poter aprire.',
    benefits: [
      {
        title: 'Lo stesso disco su ogni Mac',
        text: 'Tutti vedono le stesse cartelle nel Finder. Un file copiato da un collega compare sul tuo Mac in meno di un secondo, senza sincronizzare né mandare link.',
        readout: 'File nuovi in 0,6 s',
        more: { path: '/introduction/', label: 'Cosa fa' },
      },
      {
        title: 'Spazio solo per quello che apri',
        text: 'I progetti restano nel cloud. Quando ne apri uno resta sul Mac e la volta dopo si apre subito; quando lo spazio finisce, le copie usate meno di recente fanno posto da sole.',
        readout: '3 TB su un Mac da 512 GB',
        more: { path: '/how-it-works/', label: 'Come funzionano le copie' },
      },
      {
        title: 'Si apre nelle app che usi',
        text: 'CapCut, Final Cut e il Finder aprono i file dove sono, nello stesso posto su ogni Mac. Un video parte mentre arriva.',
        readout: 'Niente da scaricare prima',
        more: { path: '/how-it-works/#when-the-network-drops', label: 'Senza internet, e in gruppo' },
      },
    ],
    usesTitle: 'Per cosa lo usano',
    usesLead: 'Qualsiasi cosa pesante che un gruppo apre più spesso di quanto la modifichi.',
    uses: [
      {
        title: 'Montaggio video',
        who: 'Montatori, produzioni',
        text: 'Monta in CapCut o Final Cut con il girato sul disco. Una clip parte mentre arriva e poi resta sul Mac, così muoversi sulla timeline resta fluido.',
      },
      {
        title: 'Servizi e archivi fotografici',
        who: 'Fotografi, studi',
        text: 'Ogni servizio sul disco condiviso, con i RAW apribili da qualsiasi Mac. Ognuno tiene il suo catalogo, le foto stanno in un posto solo.',
      },
      {
        title: 'Design, 3D e architettura',
        who: 'Studi di design e di architettura',
        text: 'File di progetto pesanti, modelli, texture e render, tenuti una volta sola per tutto il gruppo. Ognuno tiene sul Mac quello su cui lavora.',
      },
      {
        title: 'Un archivio condiviso',
        who: 'Qualsiasi gruppo',
        text: 'I progetti finiti in un posto che tutti possono aprire, invece che su dischi in uno scaffale o in un cloud con prezzo a persona.',
      },
    ],
    notFitTitle: 'Dove non va bene',
    notFit: [
      'Migliaia di file minuscoli salvati tutti insieme, come codice o cache delle app: ognuno ci mette un momento a salvarsi.',
      `Computer con Windows o Linux: ${name} è per Mac.`,
      'Lavorare senza internet: puoi aprire quello che è già sul Mac, ma non salvare.',
      'Permessi per cartella: chi ha un disco lo vede tutto.',
    ],
    howTitle: 'Come funziona',
    howLead: `${name} lavora in silenzio nella barra dei menu. Nessuno nel gruppo deve sapere più di questo.`,
    steps: [
      { title: 'I file stanno nel cloud', text: 'In uno spazio scelto dal team, una copia sola per tutti.' },
      { title: `${name} li mostra nel Finder`, text: 'Su ogni Mac, come un disco solo con le stesse cartelle.' },
      { title: 'Quello che apri resta sul Mac', text: 'Così la volta dopo si apre subito, e il resto non occupa spazio.' },
    ],
    howMore: 'I dettagli, per chi lo installa',
    costTitle: 'Paghi lo spazio, non le persone',
    costLead: 'I file stanno in uno spazio cloud scelto dal team. Paghi lo spazio e un piccolo server, qualunque sia il numero di persone che usano il disco.',
    costReadout: '3 TB per un gruppo di qualsiasi dimensione: circa 40-55 € al mese',
    costCompare: 'I dischi condivisi con prezzo a persona costano di più a ogni collega che entra. Qui un collega nuovo non costa niente.',
    costHidden: 'Quello che serve è qualcuno che lo installi e ci dia un’occhiata: conviene con più persone, più dati, o file che devono restare in uno spazio che controlli tu.',
    costMore: 'I costi, nel dettaglio',
    openTitle: 'Open source, sul tuo server',
    openSource: {
      title: 'Open source',
      text: 'Il codice è pubblico e libero. L’app è MIT; il server è AGPL-3.0, così chi ne offre una copia modificata come servizio condivide le modifiche.',
      readout: 'MIT · AGPL-3.0',
      more: 'Licenze',
    },
    hosting: {
      title: 'Sul tuo server',
      text: 'A chi lo installa servono un server con Docker e uno spazio compatibile con S3, e una guida dalla macchina vuota al primo disco.',
      readout: 'Docker Compose · qualsiasi spazio S3',
      more: 'La guida al self-hosting',
    },
    installTitle: 'Installazione',
    installText: 'Incolla questa riga nel Terminale. Poi accedi con l’email con cui il team ti ha invitato, e il disco compare nel Finder.',
    installCopy: 'Copia',
    installCopied: 'Copiato',
    installRequirements: [
      'Un Mac con Apple Silicon, macOS 13 o successivo.',
      'Homebrew, l’installatore gratuito delle app per Mac: chiede la password una volta sola, per installare se stesso.',
      'Circa un minuto e mezzo per avere il disco nel Finder.',
    ],
    installMore: 'L’installazione, passo per passo',
    linksTitle: 'Per continuare',
    links: {
      docs: 'Introduzione',
      how: 'Come funziona',
      costs: 'Costi',
      selfHosting: 'Self-hosting',
      licenses: 'Licenze',
      github: 'GitHub',
    },
    otherLanguage: 'English',
    footer: `${name}: l’app con licenza MIT, il server AGPL-3.0.`,
  },
};
