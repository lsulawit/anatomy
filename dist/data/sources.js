const anatomy = 'https://anatomy.ttuhscep.edu/anatomytables/';
const ortho = 'https://www.orthoinfo.org/bodypart/';
const references = {
  overview: ['OpenStax · Anatomy and Physiology 2e', 'https://openstax.org/details/books/anatomy-and-physiology-2e'],
  head: ['UAMS · Muscles of the Head and Neck', 'https://medicine.uams.edu/neuroscience/education/medical-school-courses/human-structure-module/anatomy-tables/muscle-tables/muscles-of-the-head-and-neck/'],
  upper: ['Texas Tech Health El Paso · Upper limb muscles', anatomy+'muscles_upperlimb.html'],
  lower: ['Texas Tech Health El Paso · Lower limb muscles', anatomy+'muscles_lowerlimb.html'],
  back: ['Texas Tech Health El Paso · Muscles of the back', anatomy+'muscles_back.html'],
  abdomen: ['Texas Tech Health El Paso · Abdominal muscles', anatomy+'muscles_abdomen.html'],
  pectoral: ['Texas Tech Health El Paso · Shoulder, axilla and arm', 'https://anatomy.ttuhscep.edu/musculoskeletal_system/axilla_tables.html'],
  cluneal: ['Kuniya et al. · Superior cluneal nerve dissection (2013)', 'https://pubmed.ncbi.nlm.nih.gov/23641672/'],
  sciatic: ['NCBI Bookshelf · Anatomy of the sciatic nerve', 'https://www.ncbi.nlm.nih.gov/books/NBK482431/'],
  piriformis: ['NCBI Bookshelf · Piriformis muscle', 'https://www.ncbi.nlm.nih.gov/books/NBK519497/'],
  carpal: ['AAOS · Carpal tunnel syndrome', ortho+'hand-wrist/carpal-tunnel-syndrome/'],
  lumbar: ['AAOS · Lumbar disk herniation', ortho+'back/herniated-disk-in-the-lower-back/'],
  cuff: ['AAOS · Rotator cuff tears', ortho+'shoulder/rotator-cuff-tears/'],
  clavicle: ['AAOS · Clavicle fracture', ortho+'shoulder/clavicle-fracture-broken-collarbone/'],
  hamstring: ['AAOS · Hamstring injury', ortho+'hip-thigh/hamstring-muscle-injuries/'],
  cubital: ['AAOS · Ulnar nerve at the elbow', ortho+'elbow/ulnar-nerve-entrapment-at-the-elbow/'],
  eye: ['US National Eye Institute · How the eyes work', 'https://www.nei.nih.gov/eye-health-information/healthy-vision/how-eyes-work'],
  retina: ['US National Eye Institute · Retinal detachment', 'https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/retinal-detachment/types-and-causes-retinal-detachment'],
  points: ['WHO Western Pacific · Standard Acupuncture Point Locations (2008)', 'https://library.wpro.who.int/bib/11227'],
  tcm: ['WHO · International standard terminologies on traditional Chinese medicine (2022)', 'https://www.who.int/publications/i/item/9789240042322'],
  tuina: ['WHO · Benchmarks for the practice of tuina', 'https://www.who.int/publications/i/item/9789240016903'],
  acupuncture: ['WHO · Benchmarks for the practice of acupuncture', 'https://www.who.int/publications/i/item/978-92-4-001688-0']
};
export const sources = Object.fromEntries(Object.entries(references).map(([id,[label,url]]) => [id,{label,url}]));
