// Numerology calculation utilities for Healing Minimal

export interface NumerologyProfile {
  fullName: string;
  birthDate: string; // ISO format: YYYY-MM-DD
  lifePathNumber: number;
  destinyNumber: number;
  soulNumber: number;
  personalityNumber: number;
  lastCalculatedDate: string;
}

// Reduce a number to single digit (1-9)
// Master numbers 11, 22, 33 are also reduced for simplicity
function reduceToSingleDigit(num: number): number {
  while (num > 9) {
    num = num.toString().split('').reduce((sum, digit) => sum + parseInt(digit), 0);
  }
  return num;
}

// Calculate Life Path Number from birth date
export function calculateLifePath(birthDate: string): number {
  const date = new Date(birthDate);
  const day = date.getDate();
  const month = date.getMonth() + 1; // 0-indexed
  const year = date.getFullYear();
  
  const total = day + month + year;
  return reduceToSingleDigit(total);
}

// Calculate Destiny Number from full name
export function calculateDestiny(fullName: string): number {
  const letterValues: { [key: string]: number } = {
    'a': 1, 'b': 2, 'c': 3, 'd': 4, 'e': 5, 'f': 6, 'g': 7, 'h': 8, 'i': 9,
    'j': 1, 'k': 2, 'l': 3, 'm': 4, 'n': 5, 'o': 6, 'p': 7, 'q': 8, 'r': 9,
    's': 1, 't': 2, 'u': 3, 'v': 4, 'w': 5, 'x': 6, 'y': 7, 'z': 8,
    // Vietnamese characters - simplified mapping
    'á': 1, 'à': 1, 'ả': 1, 'ã': 1, 'ạ': 1, 'ă': 1, 'ắ': 1, 'ằ': 1, 'ẳ': 1, 'ẵ': 1, 'ặ': 1,
    'â': 1, 'ấ': 1, 'ầ': 1, 'ẩ': 1, 'ẫ': 1, 'ậ': 1,
    'é': 5, 'è': 5, 'ẻ': 5, 'ẽ': 5, 'ẹ': 5, 'ê': 5, 'ế': 5, 'ề': 5, 'ể': 5, 'ễ': 5, 'ệ': 5,
    'í': 9, 'ì': 9, 'ỉ': 9, 'ĩ': 9, 'ị': 9,
    'ó': 6, 'ò': 6, 'ỏ': 6, 'õ': 6, 'ọ': 6, 'ô': 6, 'ố': 6, 'ồ': 6, 'ổ': 6, 'ỗ': 6, 'ộ': 6,
    'ơ': 6, 'ớ': 6, 'ờ': 6, 'ở': 6, 'ỡ': 6, 'ợ': 6,
    'ú': 3, 'ù': 3, 'ủ': 3, 'ũ': 3, 'ụ': 3, 'ư': 3, 'ứ': 3, 'ừ': 3, 'ử': 3, 'ữ': 3, 'ự': 3,
    'ý': 7, 'ỳ': 7, 'ỷ': 7, 'ỹ': 7, 'ỵ': 7,
    'đ': 4
  };

  const total = fullName
    .toLowerCase()
    .split('')
    .reduce((sum, char) => sum + (letterValues[char] || 0), 0);
  
  return reduceToSingleDigit(total);
}

// Calculate Soul Number (vowels only)
export function calculateSoul(fullName: string): number {
  const vowels = 'aeiouáàảãạăắằẳẵặâấầẩẫậéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụưứừửữựýỳỷỹỵ';
  const letterValues: { [key: string]: number } = {
    'a': 1, 'e': 5, 'i': 9, 'o': 6, 'u': 3, 'y': 7,
    'á': 1, 'à': 1, 'ả': 1, 'ã': 1, 'ạ': 1, 'ă': 1, 'ắ': 1, 'ằ': 1, 'ẳ': 1, 'ẵ': 1, 'ặ': 1,
    'â': 1, 'ấ': 1, 'ầ': 1, 'ẩ': 1, 'ẫ': 1, 'ậ': 1,
    'é': 5, 'è': 5, 'ẻ': 5, 'ẽ': 5, 'ẹ': 5, 'ê': 5, 'ế': 5, 'ề': 5, 'ể': 5, 'ễ': 5, 'ệ': 5,
    'í': 9, 'ì': 9, 'ỉ': 9, 'ĩ': 9, 'ị': 9,
    'ó': 6, 'ò': 6, 'ỏ': 6, 'õ': 6, 'ọ': 6, 'ô': 6, 'ố': 6, 'ồ': 6, 'ổ': 6, 'ỗ': 6, 'ộ': 6,
    'ơ': 6, 'ớ': 6, 'ờ': 6, 'ở': 6, 'ỡ': 6, 'ợ': 6,
    'ú': 3, 'ù': 3, 'ủ': 3, 'ũ': 3, 'ụ': 3, 'ư': 3, 'ứ': 3, 'ừ': 3, 'ử': 3, 'ữ': 3, 'ự': 3,
    'ý': 7, 'ỳ': 7, 'ỷ': 7, 'ỹ': 7, 'ỵ': 7
  };

  const total = fullName
    .toLowerCase()
    .split('')
    .filter(char => vowels.includes(char))
    .reduce((sum, char) => sum + (letterValues[char] || 0), 0);
  
  return reduceToSingleDigit(total);
}

// Calculate Personality Number (consonants only)
export function calculatePersonality(fullName: string): number {
  const vowels = 'aeiouáàảãạăắằẳẵặâấầẩẫậéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụưứừửữựýỳỷỹỵ';
  const letterValues: { [key: string]: number } = {
    'b': 2, 'c': 3, 'd': 4, 'f': 6, 'g': 7, 'h': 8,
    'j': 1, 'k': 2, 'l': 3, 'm': 4, 'n': 5, 'p': 7, 'q': 8, 'r': 9,
    's': 1, 't': 2, 'v': 4, 'w': 5, 'x': 6, 'z': 8,
    'đ': 4
  };

  const total = fullName
    .toLowerCase()
    .split('')
    .filter(char => !vowels.includes(char) && char !== ' ')
    .reduce((sum, char) => sum + (letterValues[char] || 0), 0);
  
  return reduceToSingleDigit(total);
}

// Get daily energy number based on current date and Life Path
export function getDailyEnergy(lifePathNumber: number): number {
  const today = new Date();
  const day = today.getDate();
  const month = today.getMonth() + 1;
  const year = today.getFullYear();
  
  const dailySum = day + month + year + lifePathNumber;
  return reduceToSingleDigit(dailySum);
}

// Calculate Personal Year from birth date and current year
export function calculatePersonalYear(birthDate: string): number {
  const date = new Date(birthDate);
  const birthMonth = date.getMonth() + 1;
  const birthDay = date.getDate();
  const currentYear = new Date().getFullYear();
  
  const sum = birthMonth + birthDay + currentYear;
  return reduceToSingleDigit(sum);
}

// Calculate Personal Month from Personal Year and current month
export function calculatePersonalMonth(birthDate: string): number {
  const personalYear = calculatePersonalYear(birthDate);
  const currentMonth = new Date().getMonth() + 1;
  
  const sum = personalYear + currentMonth;
  return reduceToSingleDigit(sum);
}

// Calculate Personal Day from Personal Month and current day
export function calculatePersonalDay(birthDate: string): number {
  const personalMonth = calculatePersonalMonth(birthDate);
  const currentDay = new Date().getDate();
  
  const sum = personalMonth + currentDay;
  return reduceToSingleDigit(sum);
}

// Number meanings (Vietnamese)
export const numberMeanings: { [key: number]: { title: string; description: string; dailyMessage: string } } = {
  1: {
    title: 'Người Khởi Đầu',
    description: 'Độc lập, sáng tạo, và dẫn dắt',
    dailyMessage: 'Hôm nay là ngày để bạn khởi xướng điều gì đó mới mẻ'
  },
  2: {
    title: 'Người Hòa Hợp',
    description: 'Nhạy cảm, hợp tác, và cân bằng',
    dailyMessage: 'Hãy dành thời gian lắng nghe và kết nối với người khác'
  },
  3: {
    title: 'Người Sáng Tạo',
    description: 'Biểu đạt, vui vẻ, và truyền cảm hứng',
    dailyMessage: 'Để sự sáng tạo của bạn tỏa sáng hôm nay'
  },
  4: {
    title: 'Người Xây Dựng',
    description: 'Ổn định, thực tế, và kiên định',
    dailyMessage: 'Hôm nay hãy tập trung vào những bước đi vững chắc'
  },
  5: {
    title: 'Người Tự Do',
    description: 'Năng động, thích nghi, và khám phá',
    dailyMessage: 'Hãy thử làm mới điều gì đó nhỏ bé hôm nay'
  },
  6: {
    title: 'Người Nuôi Dưỡng',
    description: 'Yêu thương, chăm sóc, và trách nhiệm',
    dailyMessage: 'Hãy dành thời gian cho những người thân yêu'
  },
  7: {
    title: 'Người Tìm Kiếm',
    description: 'Tâm linh, soi chiếu, và trí tuệ',
    dailyMessage: 'Một ngày của sự tĩnh lặng và quan sát nội tâm'
  },
  8: {
    title: 'Người Quyền Lực',
    description: 'Thành công, mạnh mẽ, và thịnh vượng',
    dailyMessage: 'Năng lượng mạnh mẽ hôm nay - hãy tận dụng nó'
  },
  9: {
    title: 'Người Nhân Ái',
    description: 'Từ bi, chia sẻ, và hoàn thiện',
    dailyMessage: 'Hãy cho đi và buông bỏ những gì không còn phục vụ bạn'
  }
};

// Storage keys
export const STORAGE_KEY = 'healinglinh_userProfile';

// Save profile to localStorage
export function saveNumerologyProfile(profile: NumerologyProfile): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
}

// Load profile from localStorage
export function loadNumerologyProfile(): NumerologyProfile | null {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : null;
}

// Clear profile
export function clearNumerologyProfile(): void {
  localStorage.removeItem(STORAGE_KEY);
}

// Calculate full profile
export function calculateFullProfile(fullName: string, birthDate: string): NumerologyProfile {
  return {
    fullName,
    birthDate,
    lifePathNumber: calculateLifePath(birthDate),
    destinyNumber: calculateDestiny(fullName),
    soulNumber: calculateSoul(fullName),
    personalityNumber: calculatePersonality(fullName),
    lastCalculatedDate: new Date().toISOString()
  };
}
