export interface CampusLocation {
  id: string;
  name: string;
  shortName: string;
  zone: string;
  description: string;
  accentColor: string;
  /** 3D position for the floating Thai label */
  labelPos: [number, number, number];
  /** Ideal camera position when focused */
  cameraPos: [number, number, number];
  /** OrbitControls target when focused */
  targetPos: [number, number, number];
  /** Whether to show a floating 3D label above this landmark */
  showLabel: boolean;
}

export const OVERVIEW_CAMERA: {
  cameraPos: [number, number, number];
  targetPos: [number, number, number];
} = {
  cameraPos: [0, 58, 76],
  targetPos: [0, 2, -2],
};

export const CAMPUS_LOCATIONS: CampusLocation[] = [
  {
    id: 'gate',
    name: 'ประตูทางเข้าและป้ายโรงเรียน',
    shortName: 'ประตูโรงเรียนราชินี',
    zone: 'ด้านหน้า (ทิศตะวันออก)',
    description:
      'ซุ้มประตูทางเข้าหลักติดถนนใหญ่ พร้อมป้ายชื่อโรงเรียนราชินี ทางเดินสู่ลานพระพันปี และโคมไฟถนนสว่างไสวยามค่ำคืน',
    accentColor: '#2563eb',
    labelPos: [-8, 10.5, 31.5],
    cameraPos: [-8, 15, 53],
    targetPos: [-8, 3, 29],
    showLabel: true,
  },
  {
    id: 'sutthisiri',
    name: 'อาคารเรียนสุทธิสิริ',
    shortName: 'อาคารเรียนสุทธิสิริ',
    zone: 'โซนซ้าย',
    description:
      'อาคารเรียนหลักฝั่งซ้ายขนาดยาว 3 ชั้น ทอดตัวยาวจากริมถนนใหญ่ไปจนถึงริมแม่น้ำเจ้าพระยา เชื่อมต่อเป็นปีกหนึ่งของกลุ่มอาคารตัว U',
    accentColor: '#e11d48',
    labelPos: [-42, 16, 0],
    cameraPos: [-20, 22, 24],
    targetPos: [-41, 4, 0],
    showLabel: true,
  },
  {
    id: 'u-courtyard',
    name: 'กลุ่มอาคารเรียนตัว U และลานเขียว',
    shortName: 'อาคารตัว U & สนามหญ้า',
    zone: 'โซนซ้าย',
    description:
      'อาคารเรียนโอบล้อมเป็นรูปตัว U ตรงกลางเป็นสนามหญ้าและลานเขียวร่มรื่น 2 ลาน พร้อมม้านั่งและต้นไม้ใหญ่สำหรับพักผ่อน',
    accentColor: '#16a34a',
    labelPos: [-27, 13.5, 1],
    cameraPos: [-12, 26, 30],
    targetPos: [-28, 2, 0],
    showLabel: true,
  },
  {
    id: 'statue',
    name: 'รูปปั้นพระพันปี',
    shortName: 'รูปปั้นพระพันปี',
    zone: 'โซนกลาง',
    description:
      'ลานอนุสาวรีย์พระพันปีหลวงตั้งเด่นสง่างามบริเวณโซนกลาง ถัดจากทางเดินหน้าประตูโรงเรียน รายล้อมด้วยพุ่มไม้ดอกและไฟส่องสว่าง',
    accentColor: '#d97706',
    labelPos: [2.5, 11.5, 10.5],
    cameraPos: [2.5, 13, 27],
    targetPos: [2.5, 3.5, 10.5],
    showLabel: true,
  },
  {
    id: 'playground',
    name: 'สนามเด็กเล่น',
    shortName: 'สนามเด็กเล่น',
    zone: 'โซนกลาง',
    description:
      'ลานกิจกรรมสีสันสดใสสำหรับนักเรียน พร้อมสไลเดอร์ ชิงช้า ม้ากระดก และพื้นยางนิรภัยสีน่ารักอยู่ข้างรูปปั้นพระพันปี',
    accentColor: '#f97316',
    labelPos: [16, 9, 11],
    cameraPos: [16, 15, 29],
    targetPos: [16, 1.5, 11],
    showLabel: true,
  },
  {
    id: 'flagpole',
    name: 'เสาธงชาติ',
    shortName: 'เสาธงชาติ',
    zone: 'โซนกลาง',
    description:
      'ลานเสาธงชาติไทยตั้งอยู่เคียงข้างสนามเด็กเล่นและหน้าอาคารสุนันทาลัย พร้อมธงไตรรงค์โบกสะบัดอย่างสง่างาม',
    accentColor: '#0284c7',
    labelPos: [28.5, 20.5, 11.5],
    cameraPos: [21, 16, 29],
    targetPos: [28.5, 8, 11.5],
    showLabel: true,
  },
  {
    id: 'sawang-watthana',
    name: 'อาคารสว่างวัฒนา และสวนสุขภาพ',
    shortName: 'อาคารสว่างวัฒนา',
    zone: 'โซนกลาง-หลัง',
    description:
      'กลุ่มอาคารสว่างวัฒนาทั้ง 2 ปีก โอบล้อมสวนสุขภาพสีเขียวตรงกลางที่มีซุ้มไม้เลื้อยและทางเดินหินสำหรับเดินผ่อนคลาย',
    accentColor: '#0d9488',
    labelPos: [4.5, 15, -13],
    cameraPos: [19, 22, 10],
    targetPos: [4.5, 4, -13],
    showLabel: true,
  },
  {
    id: 'sunanthalai',
    name: 'อาคารสุนันทาลัย',
    shortName: 'อาคารสุนันทาลัย',
    zone: 'โซนขวา',
    description:
      'อาคารประวัติศาสตร์อันทรงคุณค่าประจำโรงเรียนราชินี ตั้งตระหง่านทางฝั่งขวาหันหน้าสู่รูปปั้นพระพันปี โดดเด่นด้วยสถาปัตยกรรมโค้งซุ้มคลาสสิก',
    accentColor: '#be123c',
    labelPos: [41, 17, 0],
    cameraPos: [13, 21, 20],
    targetPos: [38, 5, -1],
    showLabel: true,
  },
  {
    id: 'phichit',
    name: 'อาคารพิจิตร',
    shortName: 'อาคารพิจิตร',
    zone: 'โซนหน้าขวา',
    description:
      'อาคารเรียนด้านหน้าฝั่งขวาขนานกับถนนใหญ่และสนามเด็กเล่น มีมุขทางเข้าสว่างสดใสและหน้าต่างห้องเรียนเรียงราย',
    accentColor: '#ca8a04',
    labelPos: [18, 15, 24],
    cameraPos: [18, 19, 46],
    targetPos: [18, 4, 24],
    showLabel: true,
  },
  {
    id: 'basketball',
    name: 'สนามบาสเกตบอล',
    shortName: 'สนามบาสเกตบอล',
    zone: 'โซนด้านหลัง',
    description:
      'สนามบาสเกตบอลกลางแจ้งโซนด้านหลังติดอาคารสุนันทาลัยและริมแม่น้ำ พร้อมแป้นบาส อัฒจันทร์ และเสาไฟสปอร์ตไลท์สำหรับเล่นช่วงค่ำ',
    accentColor: '#ea580c',
    labelPos: [24, 10.5, -19],
    cameraPos: [14, 19, 2],
    targetPos: [24, 2, -19],
    showLabel: true,
  },
  {
    id: 'chao-phraya',
    name: 'ริมแม่น้ำเจ้าพระยา',
    shortName: 'แม่น้ำเจ้าพระยา',
    zone: 'โซนด้านหลัง',
    description:
      'แนวเขื่อนและทางเดินชมวิวริมแม่น้ำเจ้าพระยาด้านหลังโรงเรียน พร้อมเรือแล่นผ่านและแสงไฟสะท้อนผิวน้ำยามค่ำคืน',
    accentColor: '#0369a1',
    labelPos: [0, 8, -39],
    cameraPos: [0, 22, -10],
    targetPos: [0, 1, -40],
    showLabel: true,
  },
];
