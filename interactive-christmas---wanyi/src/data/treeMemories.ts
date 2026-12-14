export interface TreePhotoItem {
  id: string;
  url: string;
  label: string;
  heightNorm: number;
  angleRad: number;
  tiltRad: number;
}

export interface ChristmasLetterData {
  title: string;
  salutation: string;
  paragraphs: string[];
  closing: string;
  signature: string;
}

export const TREE_PHOTOS: TreePhotoItem[] = [
  {
    id: 'photo-1',
    url: 'https://files.leadconnectorhq.com/file/6b1accfe24c1304da1699210/20261211000145.jpg',
    label: 'Winter Memory 01',
    heightNorm: 0.72,
    angleRad: 1.72, // front-upper-left
    tiltRad: -0.05,
  },
  {
    id: 'photo-2',
    url: 'https://files.leadconnectorhq.com/file/6b1accfe74465d048a64dd1a/20261211000129.jpg',
    label: 'Winter Memory 02',
    heightNorm: 0.58,
    angleRad: 0.72, // front-mid-right
    tiltRad: 0.06,
  },
  {
    id: 'photo-3',
    url: 'https://files.leadconnectorhq.com/file/6b1ab9485e55043f729d4e88/3.jpg',
    label: 'Winter Memory 03',
    heightNorm: 0.5,
    angleRad: 2.38, // front-mid-left
    tiltRad: -0.06,
  },
  {
    id: 'photo-4',
    url: 'https://files.leadconnectorhq.com/file/6b1accfe0192ce520e47ae28/20261211000152.jpg',
    label: 'Winter Memory 04',
    heightNorm: 0.28,
    angleRad: 2.02, // front-lower-left
    tiltRad: 0.04,
  },
  {
    id: 'photo-5',
    url: 'https://files.leadconnectorhq.com/file/6b1ab94c0192ce520e44cccc/1.jpg',
    label: 'Winter Memory 05',
    heightNorm: 0.42,
    angleRad: 1.48, // center-front
    tiltRad: -0.03,
  },
  {
    id: 'photo-6',
    url: 'https://files.leadconnectorhq.com/file/6b1ab94574465d048a61f009/1.jpg',
    label: 'Winter Memory 06',
    heightNorm: 0.64,
    angleRad: 3.65, // back-left side
    tiltRad: 0.05,
  },
  {
    id: 'photo-7',
    url: 'https://files.leadconnectorhq.com/file/6b1ab9450b92155ac5e51956/1.jpg',
    label: 'Winter Memory 07',
    heightNorm: 0.44,
    angleRad: 4.72, // back-center
    tiltRad: -0.04,
  },
  {
    id: 'photo-8',
    url: 'https://files.leadconnectorhq.com/file/6b1ab9453f7f1446f616950c/1.jpg',
    label: 'Winter Memory 08',
    heightNorm: 0.3,
    angleRad: 5.75, // back-right side
    tiltRad: 0.05,
  },
];

export const ENVELOPE_PLACEMENT = {
  heightNorm: 0.31,
  angleRad: 0.96, // front-lower-right, immediately visible on initial view
  tiltRad: -0.03,
};

export const CHRISTMAS_LETTER: ChristmasLetterData = {
  title: 'Merry Christmas',
  salutation: 'To: 我妹',
  paragraphs: [
    '哇哈哈哈研究了再想要怎么设计，幸好突然思想通了。就想到怎么弄这给你了！惊不惊喜意不意外~',
    '祝我妹圣诞节快乐~！以及早日发达，让我抱大腿',
    '远离一切的烂桃花，带飞我',
  ],
  closing: '',
  signature: 'From: 你姐 帅羊 🐑',
};
