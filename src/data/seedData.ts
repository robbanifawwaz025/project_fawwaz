import { Order, ProductionSchedule, Recipe } from '../types/bakery';

export function getLocalDateString(offsetDays = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const INITIAL_RECIPES: Recipe[] = [
  {
    id: 'resep-pie-susu',
    name: 'Pie Susu',
    category: 'Kue Basah',
    yieldPcs: 25,
    notes: 'Menu harian rutin & titipan warung. Api oven harus kecil stabil agar kulit renyah dan fla tidak berpori.',
    updatedAt: '2026-10-28',
    ingredients: [
      { id: 'ing-ps-1', name: 'Tepung terigu protein sedang', amount: 250, unit: 'gr' },
      { id: 'ing-ps-2', name: 'Margarin', amount: 150, unit: 'gr' },
      { id: 'ing-ps-3', name: 'Gula halus', amount: 30, unit: 'gr' },
      { id: 'ing-ps-4', name: 'Kuning telur', amount: 4, unit: 'butir' },
      { id: 'ing-ps-5', name: 'Susu kental manis', amount: 200, unit: 'gr' },
      { id: 'ing-ps-6', name: 'Susu cair full cream', amount: 150, unit: 'ml' },
      { id: 'ing-ps-7', name: 'Tepung maizena', amount: 15, unit: 'gr' },
    ],
    steps: [
      {
        id: 'step-ps-1',
        order: 1,
        title: 'Uleni & cetak kulit pie',
        instruction: 'Campur tepung, margarin, gula halus, dan 1 kuning telur lalu cetak tipis ke cetakan pie.',
        durationMinutes: 25,
        cannotMultitask: false,
      },
      {
        id: 'step-ps-2',
        order: 2,
        title: 'Aduk adonan fla susu',
        instruction: 'Kocok 3 kuning telur, susu kental manis, susu cair, dan maizena lalu saring agar halus.',
        durationMinutes: 10,
        cannotMultitask: false,
      },
      {
        id: 'step-ps-3',
        order: 3,
        title: 'Panggang & pantau suhu oven',
        instruction: 'Tuang fla ke kulit pie, panggang api kecil 140°C sambil dipantau agar fla tidak menggelembung.',
        durationMinutes: 45,
        cannotMultitask: true,
      },
    ],
  },
  {
    id: 'resep-kue-sus',
    name: 'Kue Sus',
    category: 'Kue Basah',
    yieldPcs: 20,
    notes: 'Jangan buka tutup oven selama 25 menit pertama agar sus mengembang sempurna dan tidak kempes.',
    updatedAt: '2026-10-28',
    ingredients: [
      { id: 'ing-ks-1', name: 'Tepung terigu protein sedang', amount: 150, unit: 'gr' },
      { id: 'ing-ks-2', name: 'Margarin', amount: 100, unit: 'gr' },
      { id: 'ing-ks-3', name: 'Telur ayam', amount: 4, unit: 'butir' },
      { id: 'ing-ks-4', name: 'Air matang', amount: 250, unit: 'ml' },
      { id: 'ing-ks-5', name: 'Susu cair full cream', amount: 500, unit: 'ml' },
      { id: 'ing-ks-6', name: 'Tepung maizena', amount: 50, unit: 'gr' },
      { id: 'ing-ks-7', name: 'Gula pasir', amount: 100, unit: 'gr' },
    ],
    steps: [
      {
        id: 'step-ks-1',
        order: 1,
        title: 'Masak adonan kulit choux',
        instruction: 'Rebus air dan margarin hingga mendidih, masukkan terigu dan aduk cepat di atas kompor sampai kalis.',
        durationMinutes: 20,
        cannotMultitask: true,
      },
      {
        id: 'step-ks-2',
        order: 2,
        title: 'Spuit & panggang kulit sus',
        instruction: 'Masukkan telur bertahap, spuit di loyang, lalu panggang 200°C sampai buih hilang.',
        durationMinutes: 35,
        cannotMultitask: false,
      },
      {
        id: 'step-ks-3',
        order: 3,
        title: 'Masak vla & isi kulit sus',
        instruction: 'Masak susu, gula, dan maizena sambil diaduk terus hingga mengental lalu isikan ke kulit sus.',
        durationMinutes: 25,
        cannotMultitask: true,
      },
    ],
  },
  {
    id: 'resep-pastel',
    name: 'Pastel Renyah',
    category: 'Kue Basah',
    yieldPcs: 25,
    notes: 'Gunakan minyak hangat kuku saat mencampur terigu untuk kulit agar renyah tahan lama.',
    updatedAt: '2026-10-28',
    ingredients: [
      { id: 'ing-pt-1', name: 'Tepung terigu protein sedang', amount: 300, unit: 'gr' },
      { id: 'ing-pt-2', name: 'Margarin', amount: 60, unit: 'gr' },
      { id: 'ing-pt-3', name: 'Wortel potong dadu', amount: 200, unit: 'gr' },
      { id: 'ing-pt-4', name: 'Kentang potong dadu', amount: 200, unit: 'gr' },
      { id: 'ing-pt-5', name: 'Telur rebus', amount: 4, unit: 'butir' },
      { id: 'ing-pt-6', name: 'Bihun jagung', amount: 75, unit: 'gr' },
      { id: 'ing-pt-7', name: 'Minyak goreng', amount: 500, unit: 'ml' },
    ],
    steps: [
      {
        id: 'step-pt-1',
        order: 1,
        title: 'Tumis isian sayur & bihun',
        instruction: 'Tumis bumbu halus, masukkan wortel, kentang, dan bihun hingga matang lalu dinginkan.',
        durationMinutes: 20,
        cannotMultitask: false,
      },
      {
        id: 'step-pt-2',
        order: 2,
        title: 'Gilas kulit & pilin pastel',
        instruction: 'Gilas adonan kulit tipis, isi sayur dan irisan telur, lalu lipat dan pilin pinggirannya.',
        durationMinutes: 35,
        cannotMultitask: true,
      },
      {
        id: 'step-pt-3',
        order: 3,
        title: 'Goreng api sedang',
        instruction: 'Goreng pastel dalam minyak panas api sedang sambil dibolak-balik hingga kuning keemasan.',
        durationMinutes: 25,
        cannotMultitask: true,
      },
    ],
  },
  {
    id: 'resep-kue-lumpur',
    name: 'Kue Lumpur Kentang',
    category: 'Kue Basah',
    yieldPcs: 20,
    notes: 'Kukus kentang sampai benar-benar empuk dan haluskan selagi panas agar tekstur lembut.',
    updatedAt: '2026-10-25',
    ingredients: [
      { id: 'ing-kl-1', name: 'Kentang kukus halus', amount: 250, unit: 'gr' },
      { id: 'ing-kl-2', name: 'Tepung terigu protein sedang', amount: 125, unit: 'gr' },
      { id: 'ing-kl-3', name: 'Santan kental', amount: 250, unit: 'ml' },
      { id: 'ing-kl-4', name: 'Gula pasir', amount: 125, unit: 'gr' },
      { id: 'ing-kl-5', name: 'Telur ayam', amount: 2, unit: 'butir' },
      { id: 'ing-kl-6', name: 'Margarin cair', amount: 50, unit: 'gr' },
      { id: 'ing-kl-7', name: 'Kismis topping', amount: 30, unit: 'gr' },
    ],
    steps: [
      {
        id: 'step-kl-1',
        order: 1,
        title: 'Kukus & haluskan kentang',
        instruction: 'Kukus kentang selama 20 menit lalu lumatkan hingga halus dan tidak bergerindil.',
        durationMinutes: 25,
        cannotMultitask: false,
      },
      {
        id: 'step-kl-2',
        order: 2,
        title: 'Campur adonan kue lumpur',
        instruction: 'Kocok telur dan gula hingga larut, masukkan kentang, terigu, santan, dan margarin cair.',
        durationMinutes: 15,
        cannotMultitask: false,
      },
      {
        id: 'step-kl-3',
        order: 3,
        title: 'Panggang di cetakan & beri kismis',
        instruction: 'Tuang ke cetakan panas, tutup, beri kismis saat setengah matang dan pantau hingga matang.',
        durationMinutes: 30,
        cannotMultitask: true,
      },
    ],
  },
  {
    id: 'resep-bolu-tape',
    name: 'Bolu Tape Keju',
    category: 'Kue Bolu',
    yieldPcs: 16,
    notes: 'Pilih tape singkong yang manis dan buang sumbu tengahnya sebelum dilumatkan.',
    updatedAt: '2026-10-20',
    ingredients: [
      { id: 'ing-bt-1', name: 'Tape singkong manis', amount: 200, unit: 'gr' },
      { id: 'ing-bt-2', name: 'Telur ayam', amount: 5, unit: 'butir' },
      { id: 'ing-bt-3', name: 'Gula pasir', amount: 150, unit: 'gr' },
      { id: 'ing-bt-4', name: 'Tepung terigu protein sedang', amount: 180, unit: 'gr' },
      { id: 'ing-bt-5', name: 'Margarin cair', amount: 150, unit: 'gr' },
      { id: 'ing-bt-6', name: 'Keju cheddar parut', amount: 80, unit: 'gr' },
    ],
    steps: [
      {
        id: 'step-bt-1',
        order: 1,
        title: 'Haluskan tape & kocok telur',
        instruction: 'Mixer telur dan gula sampai kental berjejak, lalu masukkan tape halus.',
        durationMinutes: 20,
        cannotMultitask: true,
      },
      {
        id: 'step-bt-2',
        order: 2,
        title: 'Aduk balik terigu & margarin',
        instruction: 'Masukkan terigu dan margarin cair dengan teknik aduk balik, taburi keju parut.',
        durationMinutes: 10,
        cannotMultitask: false,
      },
      {
        id: 'step-bt-3',
        order: 3,
        title: 'Panggang loyang tulban',
        instruction: 'Panggang suhu 175°C selama 40 menit sampai matang merata.',
        durationMinutes: 40,
        cannotMultitask: false,
      },
    ],
  },
  {
    id: 'resep-nastar',
    name: 'Nastar Klasik',
    category: 'Kue Kering',
    yieldPcs: 40,
    notes: 'Menu musiman / PO khusus. Oles kuning telur dua kali saat kue sudah setengah matang.',
    updatedAt: '2026-10-14',
    ingredients: [
      { id: 'ing-ns-1', name: 'Tepung terigu protein rendah', amount: 350, unit: 'gr' },
      { id: 'ing-ns-2', name: 'Margarin', amount: 200, unit: 'gr' },
      { id: 'ing-ns-3', name: 'Gula halus', amount: 60, unit: 'gr' },
      { id: 'ing-ns-4', name: 'Kuning telur', amount: 3, unit: 'butir' },
      { id: 'ing-ns-5', name: 'Selai nanas bulat', amount: 250, unit: 'gr' },
      { id: 'ing-ns-6', name: 'Susu bubuk', amount: 40, unit: 'gr' },
    ],
    steps: [
      {
        id: 'step-ns-1',
        order: 1,
        title: 'Campur adonan kulit nastar',
        instruction: 'Aduk margarin, gula halus, dan kuning telur sebentar lalu masukkan terigu dan susu bubuk.',
        durationMinutes: 15,
        cannotMultitask: false,
      },
      {
        id: 'step-ns-2',
        order: 2,
        title: 'Pulung & isi selai nanas',
        instruction: 'Timbang kulit, isi selai nanas, dan bulatkan rapi di atas loyang.',
        durationMinutes: 40,
        cannotMultitask: true,
      },
      {
        id: 'step-ns-3',
        order: 3,
        title: 'Panggang & oles kuning telur',
        instruction: 'Panggang 20 menit, keluarkan untuk olesan kuning telur 2 kali, panggang kembali 15 menit.',
        durationMinutes: 35,
        cannotMultitask: true,
      },
    ],
  },
];

export function createInitialOrders(): Order[] {
  const today = getLocalDateString(0);
  const tomorrow = getLocalDateString(1);

  return [
    {
      id: 'ord-1',
      customerName: 'Warung Mpok Lilis (Titipan)',
      contactOrNote: 'Titipan rutin pagi, bayar sore hari setelah terjual',
      source: 'Titipan Warung',
      items: [
        { id: 'item-ord-1-1', recipeId: 'resep-pie-susu', cakeName: 'Pie Susu', quantity: 30 },
      ],
      recipeId: 'resep-pie-susu',
      cakeName: 'Pie Susu',
      quantity: 30,
      deliveryDate: today,
      deliveryTime: '08:30',
      status: 'Diproses',
      createdAt: today,
    },
    {
      id: 'ord-2',
      customerName: 'Ibu Sari Rahayu',
      contactOrNote: 'Pesan lewat WA untuk arisan RT, diambil sendiri ke rumah',
      source: 'WhatsApp',
      items: [
        { id: 'item-ord-2-1', recipeId: 'resep-kue-sus', cakeName: 'Kue Sus', quantity: 25 },
      ],
      recipeId: 'resep-kue-sus',
      cakeName: 'Kue Sus',
      quantity: 25,
      deliveryDate: today,
      deliveryTime: '11:00',
      status: 'Menunggu',
      createdAt: today,
    },
    {
      id: 'ord-3',
      customerName: 'Bapak Hendra',
      contactOrNote: 'Datang langsung ke rumah, minta pastel hangat untuk rapat kantor',
      source: 'Datang Langsung',
      items: [
        { id: 'item-ord-3-1', recipeId: 'resep-pastel', cakeName: 'Pastel Renyah', quantity: 30 },
      ],
      recipeId: 'resep-pastel',
      cakeName: 'Pastel Renyah',
      quantity: 30,
      deliveryDate: today,
      deliveryTime: '13:30',
      status: 'Menunggu',
      createdAt: today,
    },
    {
      id: 'ord-4',
      customerName: 'Ibu Maya Puspita',
      contactOrNote: 'Pesan lewat WA, menu lama sudah jarang dibuat',
      source: 'WhatsApp',
      items: [
        { id: 'item-ord-4-1', recipeId: 'resep-kue-lumpur', cakeName: 'Kue Lumpur Kentang', quantity: 20 },
      ],
      recipeId: 'resep-kue-lumpur',
      cakeName: 'Kue Lumpur Kentang',
      quantity: 20,
      deliveryDate: tomorrow,
      deliveryTime: '09:30',
      status: 'Menunggu',
      createdAt: today,
    },
    {
      id: 'ord-5',
      customerName: 'Mbak Rina (Pengajian)',
      contactOrNote: 'Pesan lewat WA untuk besok siang (2 jenis kue), diantar sendiri',
      source: 'WhatsApp',
      items: [
        { id: 'item-ord-5-1', recipeId: 'resep-bolu-tape', cakeName: 'Bolu Tape Keju', quantity: 16 },
        { id: 'item-ord-5-2', recipeId: 'resep-pastel', cakeName: 'Pastel Renyah', quantity: 20 },
      ],
      recipeId: 'resep-bolu-tape',
      cakeName: 'Bolu Tape Keju, Pastel Renyah',
      quantity: 36,
      deliveryDate: tomorrow,
      deliveryTime: '12:00',
      status: 'Menunggu',
      createdAt: today,
    },
  ];
}

export function createInitialSchedules(): ProductionSchedule[] {
  const today = getLocalDateString(0);

  return [
    {
      id: 'sch-1',
      orderId: 'ord-1',
      date: today,
      startTime: '05:30',
      endTime: '06:50',
      notes: 'Mulai subuh agar sempat antar titipan warung jam 08:00',
    },
    {
      id: 'sch-2',
      orderId: 'ord-2',
      date: today,
      startTime: '07:00',
      endTime: '08:20',
      notes: 'Vla sus dimasak setelah pie susu selesai dipanggang',
    },
  ];
}
