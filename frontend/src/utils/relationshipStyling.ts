// Pastel color palettes và styling cho từng relationship type

export type RelationType = 'crush' | 'partner' | 'friend' | 'family' | 'colleague';

// Relationship types will be populated with i18n translations
export const getRelationshipTypes = (i18n: any) => [
  { id: 'crush' as RelationType, label: i18n.compatibility.relationshipTypes.crush.label, emoji: '💕', desc: i18n.compatibility.relationshipTypes.crush.desc },
  { id: 'partner' as RelationType, label: i18n.compatibility.relationshipTypes.partner.label, emoji: '💑', desc: i18n.compatibility.relationshipTypes.partner.desc },
  { id: 'friend' as RelationType, label: i18n.compatibility.relationshipTypes.friend.label, emoji: '👯', desc: i18n.compatibility.relationshipTypes.friend.desc },
  { id: 'family' as RelationType, label: i18n.compatibility.relationshipTypes.family.label, emoji: '🏡', desc: i18n.compatibility.relationshipTypes.family.desc },
  { id: 'colleague' as RelationType, label: i18n.compatibility.relationshipTypes.colleague.label, emoji: '💼', desc: i18n.compatibility.relationshipTypes.colleague.desc }
];

// Keep for backward compatibility (defaults to Vietnamese)
export const relationshipTypes = [
  { id: 'crush' as RelationType, label: 'Crush', emoji: '💕', desc: 'Người bạn đang thầm thích' },
  { id: 'partner' as RelationType, label: 'Người yêu', emoji: '💑', desc: 'Đang hẹn hò hoặc đã kết hôn' },
  { id: 'friend' as RelationType, label: 'Bạn thân', emoji: '👯', desc: 'Bạn bè thân thiết' },
  { id: 'family' as RelationType, label: 'Gia đình', emoji: '🏡', desc: 'Bố mẹ, anh chị em' },
  { id: 'colleague' as RelationType, label: 'Đồng nghiệp', emoji: '💼', desc: 'Sếp hoặc đồng nghiệp' }
];

export const getRelationshipStyling = (type: RelationType | null) => {
  const styles = {
    crush: {
      cardBg: 'linear-gradient(135deg, rgba(255, 240, 245, 0.7) 0%, rgba(251, 231, 213, 0.4) 100%)',
      border: '1px solid rgba(255, 192, 203, 0.3)',
      shadow: '0 12px 40px rgba(255, 192, 203, 0.12)',
      badgeColor: '#D87093',
      scoreBg: 'linear-gradient(135deg, #D87093 0%, #FFB6C1 100%)',
      meterBg: 'linear-gradient(90deg, #D87093 0%, #FFB6C1 100%)',
      emoji: '💕',
      scoreLabel: 'Độ Chemistry',
      meterStart: '😬 Không có cảm giác',
      meterEnd: '💕 Rung động',
      verdicts: {
        high: { title: '💕 Có cảm giác rồi đó!', subtitle: 'Chemistry tự nhiên - đừng bỏ lỡ!' },
        medium: { title: '💭 Có tiềm năng phát triển', subtitle: 'Khác biệt nhưng có thể học hỏi nhau' },
        low: { title: '😅 Có lẽ chỉ là bạn thôi', subtitle: 'Không sao - người phù hợp đang đợi bạn' }
      }
    },
    partner: {
      cardBg: 'linear-gradient(135deg, rgba(251, 231, 213, 0.7) 0%, rgba(255, 245, 235, 0.7) 100%)',
      border: '1px solid rgba(251, 231, 213, 0.4)',
      shadow: '0 12px 40px rgba(251, 231, 213, 0.15)',
      badgeColor: '#D4936C',
      scoreBg: 'linear-gradient(135deg, #D4936C 0%, #F4C2A0 100%)',
      meterBg: 'linear-gradient(90deg, #D4936C 0%, #F4C2A0 100%)',
      emoji: '💑',
      scoreLabel: 'Độ hòa hợp',
      meterStart: '❄️ Thiếu sự kết nối',
      meterEnd: '🔥 Tâm đầu ý hợp',
      verdicts: {
        high: { title: '🔥 Cặp đôi hoàn hảo!', subtitle: 'Hai bạn rất hợp - hiếm có!' },
        medium: { title: '💫 Cần thấu hiểu thêm', subtitle: 'Khác biệt nhưng bổ sung cho nhau' },
        low: { title: '💪 Cần nhiều nỗ lực', subtitle: 'Thách thức lớn - cân nhắc kỹ' }
      }
    },
    friend: {
      cardBg: 'linear-gradient(135deg, rgba(201, 229, 233, 0.5) 0%, rgba(230, 247, 245, 0.7) 100%)',
      border: '1px solid rgba(201, 229, 233, 0.4)',
      shadow: '0 12px 40px rgba(201, 229, 233, 0.15)',
      badgeColor: '#5BA8A0',
      scoreBg: 'linear-gradient(135deg, #5BA8A0 0%, #89CFF0 100%)',
      meterBg: 'linear-gradient(90deg, #5BA8A0 0%, #89CFF0 100%)',
      emoji: '✨',
      scoreLabel: 'Độ hiểu nhau',
      meterStart: '😐 Khó hiểu nhau',
      meterEnd: '✨ Tri kỷ',
      verdicts: {
        high: { title: '✨ Tri kỷ thật sự!', subtitle: 'Hiểu nhau không cần nói' },
        medium: { title: '🌱 Bạn tốt được', subtitle: 'Cần thời gian để hiểu nhau' },
        low: { title: '🤔 Khác biệt nhiều', subtitle: 'Không phải ai cũng hợp - bình thường thôi' }
      }
    },
    family: {
      cardBg: 'linear-gradient(135deg, rgba(230, 223, 239, 0.5) 0%, rgba(240, 235, 245, 0.7) 100%)',
      border: '1px solid rgba(230, 223, 239, 0.4)',
      shadow: '0 12px 40px rgba(230, 223, 239, 0.15)',
      badgeColor: '#9D84B7',
      scoreBg: 'linear-gradient(135deg, #9D84B7 0%, #C5A9D0 100%)',
      meterBg: 'linear-gradient(90deg, #9D84B7 0%, #C5A9D0 100%)',
      emoji: '🌸',
      scoreLabel: 'Độ kết nối',
      meterStart: '🥀 Mâu thuẫn nhiều',
      meterEnd: '🌸 Ấm áp',
      verdicts: {
        high: { title: '🌸 Gia đình hòa thuận!', subtitle: 'Kết nối sâu sắc và ấm áp' },
        medium: { title: '🌿 Có thể hòa hợp hơn', subtitle: 'Chấp nhận khác biệt sẽ tốt hơn' },
        low: { title: '🌱 Cần kiên nhẫn', subtitle: 'Yêu thương nhưng cũng cần ranh giới' }
      }
    },
    colleague: {
      cardBg: 'linear-gradient(135deg, rgba(245, 240, 235, 0.7) 0%, rgba(235, 230, 225, 0.5) 100%)',
      border: '1px solid rgba(200, 195, 190, 0.3)',
      shadow: '0 12px 40px rgba(200, 195, 190, 0.12)',
      badgeColor: '#8B7355',
      scoreBg: 'linear-gradient(135deg, #8B7355 0%, #A89A85 100%)',
      meterBg: 'linear-gradient(90deg, #8B7355 0%, #A89A85 100%)',
      emoji: '🤝',
      scoreLabel: 'Độ hợp tác',
      meterStart: '⚠️ Khó làm việc',
      meterEnd: '🤝 Hiệu quả',
      verdicts: {
        high: { title: '🤝 Đồng đội tuyệt vời!', subtitle: 'Làm việc chung hiệu quả cao' },
        medium: { title: '⚡ Làm việc được nhưng cần điều chỉnh', subtitle: 'Cần giao tiếp rõ ràng hơn' },
        low: { title: '⚠️ Cẩn trọng khi hợp tác', subtitle: 'Hạn chế làm việc trực tiếp nếu có thể' }
      }
    }
  };

  return styles[type || 'crush'];
};

export const getScoreVerdict = (score: number, type: RelationType | null) => {
  const styling = getRelationshipStyling(type);
  
  if (score >= 80) return styling.verdicts.high;
  if (score >= 60) return styling.verdicts.medium;
  return styling.verdicts.low;
};

export const getScoreNarrative = (yourNumber: number, theirNumber: number, score: number, type: RelationType | null) => {
  const diff = Math.abs(yourNumber - theirNumber);
  const isComplement = (yourNumber + theirNumber) % 2 === 0;
  const isSame = yourNumber === theirNumber;
  
  const narratives: Record<RelationType, { high: string; medium: string; low: string }> = {
    crush: {
      high: isSame 
        ? `Hai bạn cùng số ${yourNumber} - giống nhau đến kỳ lạ! Chemistry này đến từ sự đồng điệu sâu sắc, hiểu nhau mà không cần giải thích.`
        : diff <= 2
        ? `Số ${yourNumber} và ${theirNumber} rất gần nhau về năng lượng - tính cách bổ sung tự nhiên. Sức hút đến từ sự cân bằng: bạn có những gì họ thiếu, họ có những gì bạn cần.`
        : `Số ${yourNumber} và ${theirNumber} tạo chemistry bất ngờ! Khác biệt lớn nhưng chính điều này tạo ra sự cuốn hút mãnh liệt - hai thế giới đối lập thu hút nhau.`,
      medium: isComplement
        ? `Số ${yourNumber} và ${theirNumber} có tiềm năng phát triển tốt. Tính cách bổ sung cho nhau, nhưng cần thời gian để điều chỉnh nhịp độ.`
        : `Chemistry ở mức vừa phải - có sự quan tâm nhưng chưa đủ mạnh. Cần nỗ lực từ cả hai để khám phá sâu hơn.`,
      low: diff >= 5
        ? `Số ${yourNumber} và ${theirNumber} quá khác biệt về approach cuộc sống. Chemistry thấp vì hai người nhìn cuộc sống từ hai góc độ hoàn toàn khác nhau.`
        : `Dường như hai bạn không đủ compatible - không phải lỗi của ai, đơn giản là frequency khác nhau.`
    },
    partner: {
      high: isSame
        ? `Cùng số ${yourNumber} - partnership mạnh mẽ! Hòa hợp đến từ sự đồng điệu về giá trị sống và cách yêu thương.`
        : `Số ${yourNumber} và ${theirNumber} tạo nên balance tuyệt vời. Điểm mạnh của người này bù đắp điểm yếu của người kia - đó là công thức của tình yêu lâu dài.`,
      medium: `Số ${yourNumber} và ${theirNumber} có thể build relationship tốt, nhưng cần thấu hiểu sâu hơn. Khác biệt không phải vấn đề, miễn là cả hai sẵn sàng lắng nghe và điều chỉnh.`,
      low: `Hai số này có fundamental differences khó dung hòa trong long-term relationship. Hòa hợp thấp vì approach về tình yêu và cam kết quá khác nhau.`
    },
    friend: {
      high: `Số ${yourNumber} và ${theirNumber} là combo tri kỷ! Hiểu nhau sâu sắc vì cùng wavelength - loại bạn mà không cần giải thích nhiều.`,
      medium: `Có thể là bạn tốt, nhưng cần thời gian build understanding. Khác biệt về cách suy nghĩ nhưng có thể học hỏi nhiều từ nhau.`,
      low: `Tính cách khác biệt khiến việc hiểu nhau khó khăn. Có thể là acquaintance nhưng khó trở thành close friends.`
    },
    family: {
      high: `Kết nối gia đình mạnh mẽ! Số ${yourNumber} và ${theirNumber} có sự thấu hiểu tự nhiên - gia đình ấm áp nhờ sự hòa hợp này.`,
      medium: `Có love nhưng cần patience. Khác biệt về cách nhìn nhận cuộc sống nhưng vẫn có thể harmonious nếu respect boundaries.`,
      low: `Mối quan hệ gia đình có thể nhiều tension. Quan trọng là set boundaries và accept rằng không phải lúc nào cũng hiểu nhau 100%.`
    },
    colleague: {
      high: `Teamwork xuất sắc! Số ${yourNumber} và ${theirNumber} complement nhau trong work - collaboration hiệu quả và ít conflict.`,
      medium: `Làm việc được nhưng cần communication rõ ràng. Work style khác nhau nên cần align expectations ngay từ đầu.`,
      low: `Hợp tác có thể gặp nhiều khó khăn. Work approach quá khác biệt - nên minimize direct collaboration nếu có thể.`
    }
  };
  
  const level = score >= 80 ? 'high' : score >= 60 ? 'medium' : 'low';
  return narratives[type || 'crush'][level];
};

export const getEmotionalClosure = (score: number, type: RelationType | null) => {
  const closures: Record<RelationType, { high: string; medium: string; low: string }> = {
    crush: {
      high: '💫 Đừng overthink - chemistry tự nhiên này hiếm có! Hãy mở lòng và để mọi thứ diễn ra tự nhiên.',
      medium: '💭 Có spark nhưng cần thời gian. Đừng rush - tìm hiểu nhau từ từ, chemistry có thể grow với thời gian.',
      low: '🌸 Đôi khi không phải chemistry là không tốt - chỉ là chưa đúng người. Người phù hợp hơn đang đợi bạn ở đâu đó.'
    },
    partner: {
      high: '💕 Relationship này có nền tảng vững chắc. Nurture nó bằng communication và appreciation - đây là điều đáng trân trọng.',
      medium: '🌱 Tình yêu không chỉ là compatibility - còn là commitment. Nếu cả hai willing to work, relationship này có thể beautiful.',
      low: '🌊 Đôi khi yêu thương không đủ nếu không compatible. Đừng force - hạnh phúc cần đến từ cả hai phía.'
    },
    friend: {
      high: '✨ Tri kỷ như thế này là treasure! Cherish friendship này và đừng take it for granted.',
      medium: '🌿 Friendship cần nurturing. Nếu cả hai effort, có thể become close - nhưng đừng force nếu natural flow không có.',
      low: '🍃 Không phải ai cũng phải là best friend. Acquaintance thoải mái cũng là một loại connection valuable.'
    },
    family: {
      high: '🌸 Gia đình hòa thuận là blessing. Express gratitude và maintain connection này.',
      medium: '🌿 Yêu thương gia đình không có nghĩa phải agree về mọi thứ. Respect differences là chìa khóa.',
      low: '🌱 Family love phức tạp. Set healthy boundaries không có nghĩa là không yêu - đó là cách protect năng lượng của bạn.'
    },
    colleague: {
      high: '🤝 Đồng đội tốt là tài sản! Maintain professional relationship này bằng clear communication.',
      medium: '⚡ Work relationship cần clarity. Set expectations rõ ràng để avoid misunderstandings.',
      low: '⚠️ Không hợp work style thì nên adjust collaboration. Professional không nghĩa là phải personal compatibility.'
    }
  };
  
  const level = score >= 80 ? 'high' : score >= 60 ? 'medium' : 'low';
  return closures[type || 'crush'][level];
};

// Calculate compatibility score based on life path numbers
export const calculateCompatibility = (yourNumber: number, theirNumber: number): number => {
  // Base compatibility matrix
  const compatibilityMatrix: Record<number, Record<number, number>> = {
    1: { 1: 85, 2: 70, 3: 88, 4: 65, 5: 92, 6: 75, 7: 68, 8: 78, 9: 72 },
    2: { 1: 70, 2: 90, 3: 75, 4: 82, 5: 68, 6: 95, 7: 80, 8: 72, 9: 88 },
    3: { 1: 88, 2: 75, 3: 82, 4: 65, 5: 95, 6: 78, 7: 70, 8: 72, 9: 85 },
    4: { 1: 65, 2: 82, 3: 65, 4: 88, 5: 60, 6: 85, 7: 78, 8: 90, 9: 70 },
    5: { 1: 92, 2: 68, 3: 95, 4: 60, 5: 75, 6: 70, 7: 85, 8: 72, 9: 78 },
    6: { 1: 75, 2: 95, 3: 78, 4: 85, 5: 70, 6: 90, 7: 72, 8: 75, 9: 92 },
    7: { 1: 68, 2: 80, 3: 70, 4: 78, 5: 85, 6: 72, 7: 88, 8: 70, 9: 82 },
    8: { 1: 78, 2: 72, 3: 72, 4: 90, 5: 72, 6: 75, 7: 70, 8: 85, 9: 68 },
    9: { 1: 72, 2: 88, 3: 85, 4: 70, 5: 78, 6: 92, 7: 82, 8: 68, 9: 80 }
  };

  return compatibilityMatrix[yourNumber]?.[theirNumber] || 70;
};
