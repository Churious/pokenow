import type { HotspotEditorialContent, SourceReference } from '../../types';

const VERIFIED = '2026-12-09';

const POKEMON_GO_NEWS: SourceReference = {
  label: 'Pokémon GO 공식 뉴스',
  url: 'https://pokemongo.com/news',
  kind: 'official',
};

/** Korean translations of per-hotspot editorial profiles. */
export const KO_HOTSPOT_CONTENT: Readonly<Record<string, HotspotEditorialContent>> = {
  'pier-39': {
    hotspotId: 'pier-39',
    overview:
      '피어 39(Pier 39)는 피셔맨스 워프(Fisherman’s Wharf)에 있는 해안가 보행 복합 공간으로, 나무 보드워크를 중심으로 만 건너 알카트라즈와 이스트 베이를 바라볼 수 있습니다. 공공 산책로는 매일 개방되며, 서쪽의 바다사자 부두는 이 지역에서 가장 믿을 만한 무료 명소 중 하나로 남아 있습니다.',
    selectionReason:
      '만에 접한 평지형 랜드마크로, 가장자리에 전통 노면전차 정류장이 있습니다. 특별히 찾아갈 목적지라기보다 피셔맨스 워프를 둘러보는 방문객에게 실용적인 기준점입니다.',
    accessNotes: [
      '산책로와 바다사자 관람 구역은 무료로 공개되어 있으며, 개별 상점의 영업시간은 각자 정합니다.',
      '정오 관광객과 주말 인파로 보드워크 통행이 느려질 수 있으며, 특히 비치 스트리트(Beach Street) 입구 근처가 그렇습니다.',
      '맑은 날에도 만의 바람이 차갑습니다. 아침과 저녁에는 가벼운 겉옷이 유용합니다.',
    ],
    transitNotes: [
      'Muni의 F 마켓 & 워프스(F Market & Wharves) 전통 노면전차가 엠바카데로 & 스톡턴 스트리트(The Embarcadero & Stockton St)에 서며, 피어에서 걸어서 짧은 거리입니다.',
      'Muni 버스와 블루 앤 골드 플릿(Blue & Gold Fleet) 페리도 피셔맨스 워프 일대를 운행합니다. 늦게 돌아올 때는 현재 운행 시간표를 확인하세요.',
    ],
    localPlayNotes: [
      '휴대폰은 앞주머니에 넣고, 멈춰서 플레이하기 전에 주요 통행 흐름에서 벗어나세요.',
      '안개와 바람 때문에 화면을 읽기 어려울 수 있습니다. 상점 근처 바람막이가 피어 끝의 탁 트인 곳보다 편안할 때가 많습니다.',
      '피어는 실제로 운영되는 관광 지역이므로 자전거, 배달 카트, 공연자에게 공간을 내주세요.',
    ],
    eventNotes: [
      '피어 39는 태평양 시간대(America/Los_Angeles)에 있어, 레이드 아워 같은 현지 시각 이벤트가 계절과 관계없이 패서디나와 같은 시각에 시작합니다.',
      '현재 날짜는 공식 이벤트 피드에서 확인하세요. 연휴 인파에 따라 산책로에서 접근 가능한 구간이 달라질 수 있습니다.',
    ],
    communityNotes: [
      '캠프파이어(Campfire)는 주변 레이드와 모임을 찾는 공식 수단입니다. PokeNow의 커뮤니티 디렉터리는 등록을 요청한 모임만 수록합니다.',
    ],
    nearbyComparison:
      '패서디나의 로즈 볼은 같은 태평양 시간대를 쓰지만 이벤트 당일 출입 규칙이 있는 내륙 경기장이고, 피어 39는 티켓 없이 걸을 수 있는 공개 해안 산책로입니다.',
    limitationsNote:
      'PokeNow는 체육관이나 포켓스톱 위치·개수를 공개하지 않으며, 피어의 영업시간, 혼잡도, 임시 폐쇄는 추적하지 않습니다.',
    sources: [
      { label: '피어 39 공식 사이트', url: 'https://www.pier39.com/', kind: 'official' },
      { label: 'SFMTA F 마켓 & 워프스', url: 'https://www.sfmta.com/routes/f-market-wharves', kind: 'transit' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'rose-bowl': {
    hotspotId: 'rose-bowl',
    overview:
      '로즈 볼(Rose Bowl)은 패서디나의 아로요 세코(Arroyo Seco)에 있는 역사적인 경기장으로, 공원 지역과 브룩사이드 골프 코스에 둘러싸여 있습니다. Pokémon GO Tour: 로스앤젤레스가 열린 장소이며, 평소에는 경기장을 도는 순환로가 공개 산책로로 쓰입니다.',
    selectionReason:
      '공식 Pokémon GO Tour 개최 이력이 있는 세계적으로 알아보기 쉬운 장소이고, 로스앤젤레스 다운타운에서 철도와 버스로 이어집니다. 티켓 이벤트를 기준으로 계획하는 플레이어에게 유용합니다.',
    accessNotes: [
      '티켓 이벤트 당일에는 경기장 입장, 가방 규정, 주변부 출입을 주최 측이 통제합니다. 평소 순환로가 열려 있다고 가정하지 말고 이벤트 페이지를 따르세요.',
      '이벤트가 없는 날에는 아로요 세코 주변의 공공 도로와 산책로에 머무르세요. 골프 코스와 경기장 내부는 공개 플레이 공간이 아닙니다.',
      '패서디나의 여름 오후는 덥고 그늘이 적습니다. 순환로에는 물과 그늘이 부족합니다.',
    ],
    transitNotes: [
      'LA 메트로 A선이 로스앤젤레스 다운타운과 패서디나의 메모리얼 파크 역(Memorial Park Station)을 잇습니다.',
      '패서디나 트랜짓 51번 노선과 이벤트 당일 셔틀이 경기장까지 마지막 구간을 담당합니다. 셔틀 승차 지점은 이벤트 페이지에서 확인하세요.',
    ],
    localPlayNotes: [
      '순환로는 러너, 자전거 이용자, 골프 코스 차량과 함께 씁니다. 도로 가장자리를 따라가세요.',
      '이벤트 당일에는 보안 검색 줄이 길어지므로 안내된 시작 시각보다 일찍 도착하세요.',
      '내륙의 패서디나는 해안보다 눈에 띄게 더울 때가 많습니다. 해변 예보 대신 현지 예보를 확인하세요.',
    ],
    eventNotes: [
      'Pokémon GO Tour: 로스앤젤레스가 로즈 볼에서 열린 적이 있습니다. 티켓 이벤트는 평소 공원 접근을 대체하거나 제한할 수 있습니다.',
      '이 장소는 태평양 시간을 따르므로, 기후는 달라도 현지 이벤트 시각은 샌프란시스코와 같습니다.',
    ],
    communityNotes: [
      '대형 이벤트 중에는 캠프파이어와 공식 이벤트 채널이 모임을 확인하는 신뢰할 만한 경로입니다. 입장이나 셔틀을 약속하는 검증되지 않은 목록은 피하세요.',
    ],
    nearbyComparison:
      '피어 39는 PokeNow의 또 다른 태평양 시간대 성지입니다. 둘 다 현지 18시 이벤트를 함께 시작하지만, 로즈 볼은 내륙이고 이벤트 당일 티켓이 필요하며 철도와 버스로 가야 하고, 피어 39는 무료 해안 산책로입니다.',
    limitationsNote:
      '공식 체육관·포켓스톱 데이터는 없으며 경기장 출입은 이벤트 일정에 따라 달라집니다. PokeNow는 그 일정을 추적하지 않습니다.',
    sources: [
      { label: '로즈 볼 스타디움 공식 사이트', url: 'https://www.rosebowlstadium.com/', kind: 'official' },
      { label: 'LA 메트로', url: 'https://www.metro.net/', kind: 'transit' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'new-york-midtown': {
    hotspotId: 'new-york-midtown',
    overview:
      '브라이언트 파크(Bryant Park)는 맨해튼 미드타운의 공공 공원으로, 뉴욕 공공도서관 본관 바로 뒤에 있고 타임스퀘어와 그랜드 센트럴에서 걸어서 짧은 거리입니다. 중앙 잔디밭, 둘레 산책로, 계절 시장이 있어 밀집한 사무 지구에서 알아보기 쉬운 만남의 장소입니다.',
    selectionReason:
      '맨해튼에서 교통이 가장 잘 연결된 공공 공간 중 하나로, 42 St–브라이언트 파크 역의 24시간 지하철과 5 Av 역의 다른 노선이 있습니다. 이 도시는 2023년과 2024년에 Pokémon GO Fest를 개최했습니다.',
    accessNotes: [
      '공원은 아침 일찍 문을 열고 늦은 저녁에 닫습니다. 정확한 운영 시간은 계절과 특별 행사에 따라 달라집니다.',
      '잔디밭은 정비, 콘서트, 겨울 빌리지 때문에 울타리가 쳐질 수 있으며, 그때는 둘레 산책로만 공공 공간으로 남습니다.',
      '도서관 화장실과 공원 매점이 유용하지만 점심시간에는 줄이 깁니다.',
    ],
    transitNotes: [
      '뉴욕 지하철 B, D, F, M 노선이 42 St–브라이언트 파크 역에 서고, 7 노선은 5 Av 역에 섭니다.',
      '지하철이 24시간 운행하므로 늦은 귀가가 공원 자체의 폐장 시각에 덜 묶입니다.',
    ],
    localPlayNotes: [
      '미드타운 인도는 점심시간과 퇴근 후에 붐빕니다. 게임을 열기 전에 통행 흐름에서 벗어나세요.',
      '빌딩 사이 겨울 바람은 예보보다 더 매섭고, 여름에는 잔디밭 그늘이 부족합니다.',
      '브로드웨이와 6번가의 보호 자전거 차로에서 자전거를 조심하세요.',
    ],
    eventNotes: [
      '뉴욕시는 2023년과 2024년에 Pokémon GO Fest를 개최했습니다. 당시에는 별도 장소에서 열린 티켓 이벤트였으므로 브라이언트 파크라고 단정하지 말고 장소를 확인하세요.',
      '이 도시는 동부 시간을 따르며, 서머타임 때문에 유럽과의 시차가 1년에 두 번 바뀝니다.',
    ],
    communityNotes: [
      '캠프파이어로 미드타운 근처에서 열리는 일을 확인하세요. PokeNow의 디렉터리는 선택 등록 방식이며 도시의 모든 모임을 수록한다고 주장하지 않습니다.',
    ],
    nearbyComparison:
      '뉴욕은 PokeNow의 유일한 동부 시간대 성지로 미국 동해안 기준을 제공합니다. 지하철 격자와 수직으로 뻗은 거리 풍경은 탁 트인 자동차 중심의 로즈 볼 순환로와 매우 다릅니다.',
    limitationsNote:
      '공원 운영 시간과 잔디밭 접근은 계절과 민간 행사에 따라 달라집니다. PokeNow는 게임 내 활동을 측정하거나 체육관 위치를 공개하지 않습니다.',
    sources: [
      { label: '브라이언트 파크 공식 사이트', url: 'https://bryantpark.org/', kind: 'official' },
      { label: 'MTA 뉴욕시 교통국', url: 'https://new.mta.info/', kind: 'transit' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'sao-paulo-consolacao': {
    hotspotId: 'sao-paulo-consolacao',
    overview:
      '콘솔라상(Consolação)은 상파울루 중심부의 지구로, 중심축인 파울리스타 대로(Avenida Paulista)는 박물관, 문화 센터, 은행, 긴 인도가 늘어선 넓은 가로수 대로입니다. 콘솔라상 지하철역은 그린선과 옐로선이 지하에서 만나는 곳에 있습니다.',
    selectionReason:
      '남아메리카 최대 도시의 중심에 있는 길고 걸을 만한 대로로, 두 노선 지하철이 바로 연결되고 일요일 차 없는 거리 프로그램이 정기적으로 열립니다.',
    accessNotes: [
      '파울리스타 대로는 많은 일요일과 공휴일에 파울리스타 아베르타(Paulista Aberta)를 위해 차량 통행이 막히고, 차도가 보행·자전거 공간이 됩니다.',
      '대로변 박물관은 보통 월요일에 휴관합니다. 문화 방문을 계획하기 전에 각 시설을 확인하세요.',
      '대로에서 옆길로 들어가면 경사가 급해지므로 지도상 짧은 거리도 계단이나 긴 블록을 뜻할 수 있습니다.',
    ],
    transitNotes: [
      '상파울루 지하철 2호선(그린)이 콘솔라상 역에 서고, 파울리스타 역에서 4호선(옐로)과 지하로 연결됩니다.',
      'SPTrans 버스가 파울리스타 대로를 따라 그리고 가로질러 운행합니다. 혼잡 시간대에는 보통 지하철이 더 간단합니다.',
    ],
    localPlayNotes: [
      '휴대폰을 몸 가까이에 두고, 번화한 중심 지구에서라면 어디서든 하듯이 특히 어두워진 뒤에는 주변을 살피세요.',
      '여름 오후에는 소나기가 강하게 쏟아집니다. 상점 입구와 지하철 통로가 유용한 피난처입니다.',
      '대로가 길기 때문에 전체를 걷기보다 역 근처 한 구간을 고르세요.',
    ],
    eventNotes: [
      '상파울루는 UTC-3을 쓰며 2019년 이후 서머타임을 시행하지 않습니다. 그래서 북미 시계가 바뀌어도 현지 이벤트 시각은 고정됩니다.',
      '이벤트 날짜는 공식 일정에서 확인하세요. 일요일 차 없는 거리는 도시 프로그램이며 Pokémon GO 이벤트가 아닙니다.',
    ],
    communityNotes: [
      '캠프파이어는 공식 레이드 탐색 도구입니다. PokeNow는 관리자가 공개 초대를 제출한 커뮤니티 모임만 수록합니다.',
    ],
    nearbyComparison:
      'PokeNow의 다른 남미 성지인 찬카이는 상파울루보다 두 시간 느린 해안 소도시로 문서화가 훨씬 적습니다. 콘솔라상은 지하철이 닿는 대도시 회랑으로 공공 영역이 훨씬 큽니다.',
    limitationsNote:
      '공개된 체육관·포켓스톱 데이터셋은 없고, 개인 안전 상황은 블록마다 다릅니다. PokeNow는 실시간 범죄나 혼잡 데이터를 제공하지 않습니다.',
    sources: [
      { label: '상파울루 지하철', url: 'https://www.metro.sp.gov.br/', kind: 'transit' },
      { label: '상파울루 시청', url: 'https://www.prefeitura.sp.gov.br/', kind: 'civic' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'seville-setas': {
    hotspotId: 'seville-setas',
    overview:
      '세타스 데 세비야(Setas de Sevilla)는 메트로폴 파라솔(Metropol Parasol)이라고도 불리는 대형 목재 차양으로, 역사 지구의 엔카르나시온 광장(Plaza de la Encarnación) 위에 있습니다. 아래 광장은 공개 공간이며 일부는 그늘이 있고, 옥상 산책로는 유료로 구시가 전망을 제공합니다.',
    selectionReason:
      '보행자 비중이 높고 밀집한 역사 지구의 중심 랜드마크이며, 이 도시는 2022년 Pokémon GO Safari Zone: 세비야를 개최했습니다.',
    accessNotes: [
      '엔카르나시온 광장은 무료로 개방되지만, 옥상 산책로는 별도 티켓과 운영 시간이 있습니다.',
      '세타스 주변 역사 지구 골목은 고르지 않고 때로 좁습니다. 계단과 배달 차량을 조심하세요.',
      '7월과 8월 오후는 매우 덥기 때문에 그늘이 있는 광장과 실내 시장이 탁 트인 거리보다 편안합니다.',
    ],
    transitNotes: [
      'TUSSAM 버스가 역사 지구와 인근 콘스티투시온 대로(Avenida de la Constitución) 축을 운행합니다.',
      '메트로센트로(Metrocentro) 트램이 중심가를 지나며, 세비야 산타 후스타 역(Seville Santa Justa)은 AVE 고속철도망과 연결됩니다.',
    ],
    localPlayNotes: [
      '긴 산책은 아침이나 저녁으로 옮기고 여름에는 물을 챙기세요.',
      '직사광선에서 휴대폰 화면이 과열될 수 있습니다. 차양 아래 그늘이나 상점 안을 이용하세요.',
      '중심가는 방문객으로 붐비므로 가방을 잘 여미고 좁은 통로를 막지 마세요.',
    ],
    eventNotes: [
      '세비야는 2022년 5월 알라미요 공원(Parque del Alamillo)에서 Pokémon GO Safari Zone: 세비야를 개최했습니다. 세타스 자체가 Safari Zone 장소는 아닙니다.',
      '스페인은 CET/CEST를 따르며, 두 도시의 여름 더위는 달라도 현지 시각 이벤트는 사라고사와 같은 시계로 진행됩니다.',
    ],
    communityNotes: [
      '캠프파이어는 주변 레이드를 찾는 공식 방법입니다. PokeNow의 디렉터리는 검토를 거친 선택 등록 목록이며 현지 모임의 완전한 지도가 아닙니다.',
    ],
    nearbyComparison:
      '사라고사는 같은 스페인 시계를 쓰지만 트램 축을 중심으로 형성된 내륙 아라곤 도시입니다. 세비야 중심가는 더 밀집하고 여름에 더 더우며 보행자 구역 비중이 높습니다.',
    limitationsNote:
      '옥상 운영 시간과 티켓 규정은 바뀝니다. PokeNow는 게임 내 체육관·포켓스톱 위치를 공개하지 않으며 혼잡도를 확인할 수 없습니다.',
    sources: [
      { label: '세타스 데 세비야 공식 사이트', url: 'https://setasdesevilla.com/', kind: 'official' },
      { label: 'TUSSAM 세비야 버스', url: 'https://www.tussam.es/', kind: 'transit' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  zaragoza: {
    hotspotId: 'zaragoza',
    overview:
      '사라고사 중심가는 피랄 광장(Plaza del Pilar)에서 에브로강을 따라 플라사 에스파냐(Plaza España)와 알하페리아(Aljafería)까지 이어지며, 아케이드 거리와 큰 강변 공원이 있습니다. 도시의 단일 트램 노선이 주요 광장, 대학가, 파르케 그란데 호세 안토니오 라보르데타(Parque Grande José Antonio Labordeta)를 잇습니다.',
    selectionReason:
      '이해하기 쉬운 트램 축 하나를 가진 작은 지역 중심 도시로, 마드리드 규모 없이 걸을 수 있는 스페인 도시를 원하는 플레이어에게 유용합니다.',
    accessNotes: [
      '피랄 광장과 강변 산책로는 공개 공간입니다. 대성당과 알하페리아는 별도의 관람 시간과 복장 규정이 있습니다.',
      '중심가는 평평하고 걸을 만하지만, 남쪽 끝의 파르케 그란데에 가려면 트램이 유용합니다.',
      '시에르소(cierzo) 바람은 겨울과 봄에 맑은 날에도 강하고 차가울 수 있습니다.',
    ],
    transitNotes: [
      '사라고사 트램 1호선이 플라사 에스파냐, 플라사 파라이소(Plaza Paraíso), 파르케 그란데에 서며 중심부 주요 구간을 담당합니다.',
      '사라고사 델리시아스 역(Zaragoza Delicias)은 AVE와 지역 열차와 연결됩니다. 트램이 닿지 않는 곳은 시내 버스가 메웁니다.',
    ],
    localPlayNotes: [
      '엘 투보(El Tubo) 주변 타파스 거리는 도시가 늦게 걷고 식사하는 저녁에 가장 붐빕니다.',
      '여름 오후는 덥고 건조합니다. 아케이드와 강변 나무가 가장 좋은 그늘입니다.',
      '트램은 자주 오지만 대학 시간대에는 붐빌 수 있으니 시간을 여유 있게 두세요.',
    ],
    eventNotes: [
      '사라고사는 세비야와 같은 CET/CEST 시계를 쓰므로 스페인의 현지 시각 이벤트가 두 도시에서 함께 시작합니다.',
      '특별 주간은 공식 이벤트 피드에서 확인하세요. 트램 운행은 Pokémon GO 이벤트와 무관합니다.',
    ],
    communityNotes: [
      '캠프파이어는 공식 레이드 지도입니다. PokeNow의 커뮤니티 목록은 작고 선택 등록 방식이므로, 목록에 없다고 해서 현지 모임이 없는 것은 아닙니다.',
    ],
    nearbyComparison:
      '세비야와 사라고사는 같은 시간대를 쓰지만, 세비야의 역사 중심가는 더 밀집하고 덥고, 사라고사는 더 열려 있고 강을 마주하며 단일 트램 노선을 중심으로 짜여 있습니다.',
    limitationsNote:
      'PokeNow는 체육관·포켓스톱 개수를 공개하지 않으며, 대성당과 알하페리아 주변 시설의 운영 시간은 계절에 따라 다릅니다.',
    sources: [
      { label: '사라고사 트램', url: 'https://www.tranviasdezaragoza.es/', kind: 'transit' },
      { label: '사라고사 시의회', url: 'https://www.zaragoza.es/', kind: 'civic' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  budapest: {
    hotspotId: 'budapest',
    overview:
      '마르그리트 섬(Margaret Island)은 마르그리트 다리와 아르파드 다리 사이에 있는 긴 다뉴브강 공원으로, 차 없는 산책로, 잔디밭, 음악 분수, 중세 수도원 유적이 있습니다. 밀집한 도심 광장이라기보다 부다페스트 한가운데의 녹지 휴식처입니다.',
    selectionReason:
      '부다와 페스트 양쪽에서 트램과 버스로 닿을 수 있는 넓고 평평한 차 없는 공원이라 도시 관광과 결합하기가 유난히 쉽습니다.',
    accessNotes: [
      '섬의 산책로와 정원은 공개 공간입니다. 팔라티누스(Palatinus) 온천과 일부 수영장은 유료이며 계절 운영합니다.',
      '자가용은 대부분 통제되지만 관리 차량과 버스는 주요 도로를 이용합니다.',
      '음악 분수와 일부 시설은 계절에 따라 운영하므로, 그것을 여행 이유로 삼기 전에 확인하세요.',
    ],
    transitNotes: [
      'BKK 트램 4·6호선이 마르그리트 다리 양쪽 끝에 서며 섬에서 걸어서 짧은 거리입니다.',
      '26번 버스가 섬을 가로질러 페스트와 부다 양쪽과 연결합니다.',
    ],
    localPlayNotes: [
      '섬은 강바람에 그대로 노출됩니다. 따뜻한 날 뒤에도 저녁에는 겉옷이 도움이 됩니다.',
      '여름에는 물가와 나무 근처에 모기가 흔하니 대비하세요.',
      '산책로는 러너와 자전거 이용자와 함께 쓰므로 멈추기 전에 옆으로 비켜서세요.',
    ],
    eventNotes: [
      '부다페스트는 스페인과 같은 CET/CEST를 따르지만 지리적으로 더 동쪽에 있습니다.',
      '대형 도시 행사로 섬이나 다리 일부가 통제될 수 있으니 현지 안내를 확인하세요.',
    ],
    communityNotes: [
      '캠프파이어는 레이드를 찾는 공식 장소입니다. PokeNow의 디렉터리는 공개 초대를 제출한 커뮤니티만 보여 줍니다.',
    ],
    nearbyComparison:
      '세비야와 사라고사는 부다페스트와 같은 시계를 쓰지만, 마르그리트 섬은 차 없는 순환로가 있는 강 공원이고 스페인 성지들은 광장과 거리 환경입니다.',
    limitationsNote:
      '계절 시설, 교량 공사, 행사 통제는 추적하지 않습니다. PokeNow는 게임 내 체육관·포켓스톱 데이터를 공개하지 않습니다.',
    sources: [
      { label: 'BKK 부다페스트 교통', url: 'https://bkk.hu/en/', kind: 'transit' },
      { label: '부다페스트 시 포털', url: 'https://budapest.hu/', kind: 'civic' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'dubai-marina': {
    hotspotId: 'dubai-marina',
    overview:
      '두바이 마리나(Dubai Marina)는 타워, 교량, 선착장이 늘어선 운하변 지구로, 물길을 따라 두바이 마리나 워크(Dubai Marina Walk)라는 공공 산책로가 이어집니다. 이 산책로는 내륙 거리와 주메이라 비치 레지던스(Jumeirah Beach Residence)의 해변 지역을 잇습니다.',
    selectionReason:
      '두바이 트램과 레드 라인이 모두 닿는 길고 조명이 밝은 해안 산책로로, 낮 더위가 지배적인 도시에서 해가 진 뒤 실용적입니다.',
    accessNotes: [
      '산책로는 무료로 개방되지만 비치 클럽, 수영장, 일부 테라스는 사유 공간입니다.',
      '공공 장소에서는 복장을 단정하게 하고, 라마단 기간에는 카페와 명소 운영 시간을 확인하세요.',
      '여름 낮 더위는 극심합니다. 해가 진 뒤나 서늘한 계절에 걷는 편이 훨씬 편안합니다.',
    ],
    transitNotes: [
      '두바이 트램이 마리나를 따라 서며 산책로와 해변, 지하철을 연결합니다.',
      '레드 라인이 소바 리얼티(Sobha Realty) 역과 DMCC 역에 서며, 물가에서 걸어서 또는 트램으로 짧은 거리입니다.',
    ],
    localPlayNotes: [
      '물을 챙기세요. 습도 때문에 체감 더위가 기온보다 심할 수 있습니다.',
      '해가 진 뒤 산책로는 러너, 전동 스쿠터, 유모차로 붐비므로 한쪽으로 붙어 다니세요.',
      '실내 쇼핑몰과 지하철역이 믿을 만한 냉방 휴식처가 됩니다.',
    ],
    eventNotes: [
      '두바이는 연중 UTC+4를 쓰고 서머타임을 시행하지 않으므로 유럽 시계가 바뀌어도 현지 이벤트 시각은 고정됩니다.',
      '연중 대부분 기간에는 오후 이벤트보다 저녁 이벤트가 더 실용적입니다.',
    ],
    communityNotes: [
      '캠프파이어는 공식 레이드 탐색 도구입니다. PokeNow의 커뮤니티 디렉터리는 선택 등록 방식이며 두바이의 모든 모임을 대표한다고 주장하지 않습니다.',
    ],
    nearbyComparison:
      '싱가포르는 PokeNow의 또 다른 더운 해안 성지지만 UTC+8에 있고 사막이 아니라 열대입니다. 두바이는 계절이 반대여서 겨울은 쾌적하고 여름은 혹독합니다.',
    limitationsNote:
      'PokeNow는 비치 클럽 출입, 공사, 게임 내 활동을 추적하지 않으며 공식 체육관·포켓스톱 데이터도 공개되지 않습니다.',
    sources: [
      { label: '두바이 도로교통국(RTA)', url: 'https://www.rta.ae/', kind: 'transit' },
      { label: '비짓 두바이', url: 'https://www.visitdubai.com/', kind: 'civic' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'singapore-marina-bay': {
    hotspotId: 'singapore-marina-bay',
    overview:
      '마리나 베이(Marina Bay)는 연속된 해안 산책로, 마리나 베이 샌즈 복합 단지, 멀라이언, 가든스 바이 더 베이로 둘러싸인 바닷물 만입니다. 베이프런트 MRT 역이 이 지역 아래에 있어 서클선과 다운타운선을 연결합니다.',
    selectionReason:
      '지붕 있는 통로와 저녁 라이트 쇼가 있는 작은 해안 지구이며, 이 도시는 2022년 가든스 바이 더 베이에서 Pokémon GO Safari Zone: 싱가포르를 개최했습니다.',
    accessNotes: [
      '산책로는 공개 공간입니다. 가든스 바이 더 베이의 온실과 일부 명소는 유료입니다.',
      '저녁 라이트 쇼는 인파를 끌므로 일찍 도착하거나 만의 덜 중심적인 구간에서 관람하세요.',
      '오후 뇌우는 갑작스럽고 강합니다. 지붕 있는 통로와 쇼핑몰 내부가 유용한 피난처입니다.',
    ],
    transitNotes: [
      '베이프런트 MRT 역은 서클선과 다운타운선이 서며 마리나 베이 지역으로 바로 이어집니다.',
      '마리나 베이 MRT 역은 걸어서 짧은 거리에 노스사우스선과 톰슨이스트코스트선을 더합니다.',
    ],
    localPlayNotes: [
      '더위와 습도가 늘 높습니다. 물을 챙기고 냉방 공간에서 쉬어 가세요.',
      '만은 해가 진 뒤 가장 밝으며, 스카이라인과 라이트 쇼가 주요 볼거리입니다.',
      '산책로 가장자리를 따라가고 자전거와 전동 킥보드를 조심하세요.',
    ],
    eventNotes: [
      '싱가포르는 연중 UTC+8을 쓰고 서머타임을 시행하지 않으므로 현지 이벤트 시각이 일정합니다.',
      'Safari Zone: 싱가포르는 가든스 바이 더 베이에서 열렸습니다. 향후 장소 변경은 공식 발표를 확인하세요.',
    ],
    communityNotes: [
      '캠프파이어는 주변 레이드를 찾는 공식 방법입니다. PokeNow의 디렉터리는 검토와 선택 등록을 거친 커뮤니티만 수록합니다.',
    ],
    nearbyComparison:
      '타이베이는 같은 UTC+8을 쓰지만, 싱가포르는 지붕 있는 연결 통로가 있는 열대 해안이고 타이베이는 GPS 흔들림이 있는 지하 철도 허브입니다.',
    limitationsNote:
      '유료 명소와 라이트 쇼 일정은 바뀝니다. PokeNow는 체육관·포켓스톱 위치나 실시간 혼잡 데이터를 공개하지 않습니다.',
    sources: [
      { label: '싱가포르 육상교통청(LTA)', url: 'https://www.lta.gov.sg/', kind: 'transit' },
      { label: '비짓 싱가포르', url: 'https://www.visitsingapore.com/', kind: 'civic' },
      { label: '가든스 바이 더 베이', url: 'https://www.gardensbythebay.com.sg/', kind: 'official' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'taipei-main-station': {
    hotspotId: 'taipei-main-station',
    overview:
      '타이베이역(Taipei Main Station)은 타이베이 MRT, 타이완 철도, 고속철도, 타오위안 공항 MRT가 만나는 도시의 주요 철도 허브입니다. 주변 블록 아래로 지하 상가와 통로망이 펼쳐져 있습니다.',
    selectionReason:
      '더위와 비를 피할 수 있는 진짜 복합 환승 거점으로, 목적지 공원이라기보다 열차 사이에 시간이 있는 플레이어에게 유용합니다.',
    accessNotes: [
      '역사 대합실은 출퇴근 시간에 붐빕니다. 승강장과 출구 사이를 이동할 때 시간을 여유 있게 두세요.',
      '지하 상가와 일부 출구는 역 자체보다 일찍 닫습니다. 막차와 출구 폐쇄 시간을 확인하세요.',
      '물품 보관함과 대기 공간이 있지만 연휴에는 금방 찹니다.',
    ],
    transitNotes: [
      '타이베이 MRT 레드선과 블루선이 타이베이역에 섭니다.',
      '타이완 철도, 타이완 고속철도, 타오위안 공항 MRT가 모두 이곳에서 연결됩니다.',
    ],
    localPlayNotes: [
      '지하에서는 GPS 정확도가 흔들릴 수 있습니다. 지도에 의존하기 전에 지상 출구로 나가세요.',
      '여름 더위와 태풍철 비 때문에 지하망이 매력적이지만, 지상 랜드마크가 길 찾기는 더 쉽습니다.',
      '역은 주요 보행 환승 지점입니다. 휴대폰을 확인하기 전에 한쪽으로 비켜서세요.',
    ],
    eventNotes: [
      '타이베이는 연중 UTC+8을 쓰고 서머타임을 시행하지 않아 싱가포르와 같은 시계입니다.',
      '이벤트 날짜는 공식 피드에서 확인하세요. 역 혼잡은 Pokémon GO보다 통근객이 주로 만듭니다.',
    ],
    communityNotes: [
      '캠프파이어는 공식 레이드 탐색 도구입니다. PokeNow의 디렉터리는 선택 등록 목록이라 모든 현지 모임을 담지 못할 수 있습니다.',
    ],
    nearbyComparison:
      '싱가포르는 같은 UTC+8 시계를 쓰지만 열대 해안이고, 타이베이는 최고의 피난처가 지하인 아열대 철도 허브입니다.',
    limitationsNote:
      '실내 GPS 흔들림과 쇼핑몰 운영 시간 변화가 플레이에 영향을 줍니다. PokeNow는 체육관·포켓스톱 데이터를 공개하지 않습니다.',
    sources: [
      { label: '타이베이 MRT', url: 'https://english.metro.taipei/', kind: 'transit' },
      { label: '타이베이 여행', url: 'https://www.travel.taipei/', kind: 'civic' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'seoul-city-hall': {
    hotspotId: 'seoul-city-hall',
    overview:
      '서울광장은 서울시청 앞의 타원형 잔디밭으로, 덕수궁과 옛 시청사 건물 옆에 있습니다. 주변 도심 거리는 사무실, 박물관, 지하철 출입구를 하나의 작은 행정 중심지로 잇습니다.',
    selectionReason:
      '서울에서 가장 붐비는 환승역 중 하나인 1·2호선 시청역이 바로 닿고, 찾기 쉬운 공공 광장이 있습니다.',
    accessNotes: [
      '광장은 공개 공간이지만 중앙 잔디밭은 시 행사, 축제, 계절 스케이트장 때문에 울타리가 쳐질 때가 있습니다.',
      '덕수궁은 별도 개방 시간을 두고 있으며 일부 구역은 입장료를 받습니다.',
      '겨울은 춥고 바람이 많으며, 여름에는 장맛비와 높은 습도가 찾아옵니다.',
    ],
    transitNotes: [
      '서울 지하철 1호선과 2호선이 모두 시청역에 섭니다.',
      '광화문과 종로까지 걸을 만하며, 주변 대로에 많은 버스 노선이 있습니다.',
    ],
    localPlayNotes: [
      '광장은 시민 집회 공간이므로 조용히 플레이할 계획이라면 행사 여부를 확인하세요.',
      '여름 더위와 겨울 추위는 온화한 봄·가을보다 훨씬 심합니다.',
      '신호등이 있는 교차로에서 건너세요. 시청 주변 넓은 도로는 차량 속도가 빠릅니다.',
    ],
    eventNotes: [
      '서울은 연중 UTC+9를 쓰고 서머타임을 시행하지 않아 도쿄, 오사카, 나고야와 같은 시계입니다.',
      '시 행사가 광장을 차지할 수 있습니다. 공식 이벤트 피드는 Pokémon GO를 다루며 시의 대관 일정은 다루지 않습니다.',
    ],
    communityNotes: [
      '캠프파이어는 레이드를 찾는 공식 장소입니다. PokeNow의 커뮤니티 디렉터리는 검토와 선택 등록을 거칩니다.',
    ],
    nearbyComparison:
      '도쿄, 오사카, 나고야는 서울과 같은 UTC+9 시계를 씁니다. 서울 성지는 지하철 환승역의 시민 광장이고, 일본 성지들은 공원이거나 철도와 공원이 결합한 지구입니다.',
    limitationsNote:
      '광장 행사와 궁궐 운영 시간은 달라집니다. PokeNow는 게임 내 활동을 측정하거나 체육관 위치를 공개하지 않습니다.',
    sources: [
      { label: '서울 공식 영문 사이트', url: 'https://english.seoul.go.kr/', kind: 'civic' },
      { label: '서울교통공사', url: 'https://www.seoulmetro.co.kr/en/', kind: 'transit' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'osaka-tennoji': {
    hotspotId: 'osaka-tennoji',
    overview:
      '덴노지(Tennoji)는 오사카 남부의 주요 교통·공원 지구로, 덴노지 공원(텐시바), 덴노지 동물원, 아베노 하루카스 타워가 중심입니다. JR 서일본, 오사카 메트로, 긴테쓰 노선이 이 지역에 모입니다.',
    selectionReason:
      '지역 노선과 근거리 노선이 만나는 실제 환승 거점이며, 역 바로 옆에 공공 공원이 있습니다.',
    accessNotes: [
      '덴노지 공원은 무료로 개방됩니다. 동물원, 온실, 일부 정원은 유료입니다.',
      '공원에는 열린 잔디밭, 산책로, 그늘진 구역이 있지만 행사 당일에는 일부가 통제될 수 있습니다.',
      '아베노 하루카스에는 전망대와 상점이 있어 비나 더위를 피하기 좋습니다.',
    ],
    transitNotes: [
      'JR 서일본의 오사카 순환선, 한와선, 야마토지선이 덴노지역에 섭니다.',
      '오사카 메트로 미도스지선과 다니마치선이 이곳에 서고, 긴테쓰 열차는 걸어서 짧은 오사카 아베노바시역을 이용합니다.',
    ],
    localPlayNotes: [
      '여름은 덥고 습합니다. 공원 나무가 도움이 되지만 물과 휴식은 여전히 중요합니다.',
      '역은 출퇴근 시간에 붐비므로 개찰구에서 벗어난 뒤에 멈추세요.',
      '공원과 동물원은 가족 공간입니다. 소음과 휴대폰 사용을 배려하세요.',
    ],
    eventNotes: [
      '오사카는 2023년과 2025년에 엑스포 ’70 기념공원에서 Pokémon GO Fest를 개최했으며 덴노지가 아닙니다. 이동 전에 장소를 확인하세요.',
      '오사카는 연중 UTC+9를 쓰며 도쿄, 나고야, 서울과 같은 시계입니다.',
    ],
    communityNotes: [
      '캠프파이어는 공식 레이드 탐색 도구입니다. PokeNow의 디렉터리는 검토된 모임의 선택 등록 목록입니다.',
    ],
    nearbyComparison:
      '나고야의 쓰루마이도 철도역 밖 공원이지만, 오사카 덴노지는 더 큰 공원, 동물원, 세 철도 사업자를 한 지구에 결합합니다.',
    limitationsNote:
      '공원과 동물원 운영 시간은 바뀝니다. PokeNow는 체육관·포켓스톱 위치를 공개하지 않으며 행사 당일 통제를 추적하지 않습니다.',
    sources: [
      { label: '오사카 메트로', url: 'https://www.osakametro.co.jp/en/', kind: 'transit' },
      { label: '오사카 정보', url: 'https://osaka-info.jp/en/', kind: 'civic' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'nagoya-tsurumai': {
    hotspotId: 'nagoya-tsurumai',
    overview:
      '쓰루마 공원(Tsuruma Park)은 나고야 중심부의 공공 공원으로, 원형 분수 광장, 벚나무, 도서관, 넓은 산책로가 있습니다. 쓰루마이 역이 바로 앞에 있으며 JR 주오선과 시영 지하철이 섭니다.',
    selectionReason:
      '철도 환승역 바로 밖의 공공 공원으로, 중앙의 원형 광장이 위에서 보면 몬스터볼 같다고 자주 비유되어 일본 Pokémon GO 커뮤니티에서 오래 알려져 있습니다.',
    accessNotes: [
      '공원은 무료로 개방되며 주요 산책로와 잔디밭에는 티켓이 없습니다.',
      '벚꽃철에는 인파가 크게 몰리고 임시 음식 노점이 생기지만, 그 시기를 벗어나면 한산합니다.',
      '분수 광장은 자연스러운 만남의 장소지만 현지 행사에도 쓰입니다.',
    ],
    transitNotes: [
      'JR 주오선과 나고야 시영 지하철 쓰루마이선이 모두 쓰루마이 역에 섭니다.',
      '나고야 버스망이 주변 동네를 잇습니다. 역을 기준으로 삼는 것이 가장 간단합니다.',
    ],
    localPlayNotes: [
      '여름은 덥고 습하며, 공원의 탁 트인 광장은 정오에 그늘이 적습니다.',
      '봄 벚꽃 주말은 붐비므로 이른 시간이나 평일에 가면 더 여유롭습니다.',
      '공원은 공공 가족 공간입니다. 여럿이 길을 막지 마세요.',
    ],
    eventNotes: [
      '나고야는 연중 UTC+9를 쓰며 도쿄, 오사카, 서울과 같은 시계입니다.',
      '이벤트 날짜는 공식 피드에서 확인하세요. 공원 자체 행사는 Pokémon GO와 별개입니다.',
    ],
    communityNotes: [
      '캠프파이어는 주변 레이드를 찾는 공식 장소입니다. PokeNow의 디렉터리는 선택 등록한 모임만 수록합니다.',
    ],
    nearbyComparison:
      '오사카 덴노지는 더 큰 공원·교통 지구이고, 쓰루마는 중앙에 분수가 있고 가장자리에 두 노선 역이 있는 작고 아늑한 공원 하나입니다.',
    limitationsNote:
      '계절 인파와 공원 행사가 접근을 바꿉니다. PokeNow는 게임 내 체육관·포켓스톱 데이터를 공개하지 않습니다.',
    sources: [
      { label: '나고야시 교통국 (일본어)', url: 'https://www.kotsu.city.nagoya.jp/', kind: 'transit' },
      { label: '나고야 정보', url: 'https://www.nagoya-info.jp/en/', kind: 'civic' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'tokyo-harajuku': {
    hotspotId: 'tokyo-harajuku',
    overview:
      '하라주쿠(Harajuku)는 JR 하라주쿠역 주변 지역으로, 요요기 공원, 메이지 신궁 경내, 오모테산도 대로가 만나는 곳입니다. 메이지진구마에 역이 걸어서 짧은 거리에 지요다선과 후쿠토신선 접근을 더합니다.',
    selectionReason:
      '도쿄에서 가장 붐비는 철도 노선 중 하나 옆에 공공 공원 산책로와 넓은 대로가 모여 있고, 유료 명소에 들어가지 않고도 걸을 공간이 충분합니다.',
    accessNotes: [
      '요요기 공원은 무료로 개방됩니다. 메이지 신궁 경내는 계절 개방 시간과 자체 예절이 있습니다.',
      '다케시타 거리는 좁고 주말에는 매우 붐빕니다. 이동할 때는 나란한 골목이나 오모테산도를 이용하세요.',
      '신궁 경내는 예배 공간이지 놀이 공간이 아닙니다. 목소리를 낮추고 안내판을 따르세요.',
    ],
    transitNotes: [
      'JR 야마노테선이 하라주쿠역에 섭니다.',
      '도쿄 메트로 지요다선과 후쿠토신선이 메이지진구마에 역에 섭니다.',
    ],
    localPlayNotes: [
      '주말은 평일보다 훨씬 붐비며, 특히 다케시타 거리와 공원 입구 주변이 그렇습니다.',
      '여름 더위와 습도가 상당합니다. 공원 나무가 도움이 되지만 물과 휴식을 대신하지는 못합니다.',
      '신궁과 공원은 규칙이 다른 별개 공간입니다. 부피 큰 플레이 장비를 신궁 건물 안으로 가져가지 마세요.',
    ],
    eventNotes: [
      '도쿄는 연중 UTC+9를 쓰며 서울, 오사카, 나고야와 같은 시계입니다.',
      '이벤트 날짜는 공식 피드에서 확인하세요. 신궁 의식과 공원 행사가 접근을 바꿀 수 있습니다.',
    ],
    communityNotes: [
      '캠프파이어는 공식 레이드 탐색 도구입니다. PokeNow의 디렉터리는 검토와 선택 등록을 거치며 도시 전체 목록이 아닙니다.',
    ],
    nearbyComparison:
      '오사카 덴노지와 나고야 쓰루마이는 공원·역 성지입니다. 하라주쿠는 큰 신궁과 패션 지구를 더하므로 조용한 공간과 붐비는 공간의 구성이 다릅니다.',
    limitationsNote:
      '신궁 운영 시간, 공원 규칙, 혼잡도는 바뀝니다. PokeNow는 체육관·포켓스톱 위치를 공개하지 않습니다.',
    sources: [
      { label: 'JR 동일본', url: 'https://www.jreast.co.jp/e/', kind: 'transit' },
      { label: '도쿄도 공원', url: 'https://www.tokyo-park.or.jp/', kind: 'civic' },
      { label: '메이지 신궁', url: 'https://www.meijijingu.or.jp/en/', kind: 'official' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'sydney-circular-quay': {
    hotspotId: 'sydney-circular-quay',
    overview:
      '서큘러 키(Circular Quay)는 시드니 항구의 페리·철도 허브로, 더 록스, 오페라 하우스 앞 광장, 로열 보태닉 가든 사이에 있습니다. 시티 서클 열차, 페리, 경전철이 모두 이 부두에서 만납니다.',
    selectionReason:
      '탁 트인 산책로와 정원이 있는 항구 환승 거점으로, 여러 교통수단으로 닿을 수 있고 계절과 관계없이 이용할 수 있습니다.',
    accessNotes: [
      '부두와 오페라 하우스 앞 광장은 공개 공간입니다. 보태닉 가든은 운영 시간이 있고 밤에는 닫습니다.',
      '새해 전야와 대형 항구 행사 때는 울타리, 인원 제한, 교통 변경이 생깁니다.',
      '여름 햇빛이 강하고 항구는 정오에 그늘이 거의 없습니다.',
    ],
    transitNotes: [
      '시드니 트레인스의 시티 서클이 서큘러 키 역에 섭니다.',
      '시드니 페리와 L2/L3 경전철도 부두에 서므로 진짜 복합 환승 허브입니다.',
    ],
    localPlayNotes: [
      '항구 바람과 햇빛은 속이기 쉽습니다. 온화한 날에도 모자와 물이 유용합니다.',
      '부두에서 오페라 하우스와 정원까지는 평평하지만 페리 도착 시간대에는 인파가 많습니다.',
      '플레이하려고 멈출 때는 페리 차단막과 자전거 도로를 비켜서세요.',
    ],
    eventNotes: [
      '시드니는 호주 동부 표준시(UTC+10)와 서머타임(UTC+11)을 따르며, 북반구 서머타임 일정과 반대입니다.',
      '12월에는 시드니 현지 시계가 유럽과 미주보다 훨씬 앞서므로, 이곳의 현지 시각 이벤트가 그 지역들이 시작하기 전에 끝납니다.',
    ],
    communityNotes: [
      '캠프파이어는 주변 레이드를 찾는 공식 장소입니다. PokeNow의 디렉터리는 검토된 모임의 선택 등록 목록입니다.',
    ],
    nearbyComparison:
      '오클랜드는 남반구 여름에 시드니보다 두 시간 앞서며 PokeNow에서 가장 이른 시간대입니다. 시드니는 현지 시각 이벤트가 시작하는 다음 주요 항구 도시입니다.',
    limitationsNote:
      '행사 당일 혼잡과 정원 운영 시간은 달라집니다. PokeNow는 게임 내 체육관·포켓스톱 데이터를 공개하지 않습니다.',
    sources: [
      { label: '뉴사우스웨일스 교통(Transport for NSW)', url: 'https://transportnsw.info/', kind: 'transit' },
      { label: '로열 보태닉 가든 시드니', url: 'https://www.botanicgardens.org.au/', kind: 'official' },
      { label: '시드니 오페라 하우스', url: 'https://www.sydneyoperahouse.com/', kind: 'official' },
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  'auckland-aotea-square': {
    hotspotId: 'auckland-aotea-square',
    overview:
      '아오테아 광장(Aotea Square)은 오클랜드 중심부 퀸 스트리트에서 벗어난 포장된 시민 광장으로, 오클랜드 시청과 아오테아 센터 옆에 있습니다. 녹지 공원이라기보다 콘서트, 시장, 공공 모임에 쓰입니다.',
    selectionReason:
      '오클랜드 버스망과 연결되고 브리토마트 철도 종점에서 걸어서 짧은 거리에 있는 평평한 중심 공공 공간입니다.',
    accessNotes: [
      '광장은 공개 공간이지만 예정된 행사로 일부가 폐쇄되거나 울타리가 쳐질 수 있습니다.',
      '주변 퀸 스트리트 일대는 버스와 보행자로 붐비므로 표시된 횡단보도로 건너세요.',
      '오클랜드 날씨는 빠르게 변합니다. 아침이 좋아 보여도 비를 막을 겉옷이 유용합니다.',
    ],
    transitNotes: [
      '오클랜드 교통(Auckland Transport) 버스가 퀸 스트리트와 인근 도로를 따라 운행합니다.',
      '브리토마트/와이테마타(Britomart/Waitematā) 역이 걸어서 짧은 거리에 있어 철도망과 연결됩니다.',
    ],
    localPlayNotes: [
      '광장은 만남의 장소이자 행사장이므로 열린 공간으로 믿기 전에 어떤 예약이 있는지 확인하세요.',
      '여름 햇빛이 강하고 포장 바닥에는 그늘이 적습니다.',
      '중심가이고 조명이 밝지만 어두워진 뒤에는 평소 도시에서처럼 주의하세요.',
    ],
    eventNotes: [
      '오클랜드는 NZST(UTC+12)와 NZDT(UTC+13)를 따르며, PokeNow 목록에서 가장 이른 주요 시간대입니다.',
      '이곳의 현지 시각 이벤트는 시드니, 아시아, 유럽, 미주보다 먼저 시작합니다.',
    ],
    communityNotes: [
      '캠프파이어는 공식 레이드 탐색 도구입니다. PokeNow의 디렉터리는 공개 초대를 제출한 커뮤니티만 수록합니다.',
    ],
    nearbyComparison:
      '오클랜드는 PokeNow에서 현지 이벤트 시각에 가장 먼저 도달하는 주요 도시입니다. 남반구 여름에는 시드니가 두 시간 뒤에 따르고, 아시아는 그보다 몇 시간 더 뒤입니다.',
    limitationsNote:
      '행사 예약과 광장 폐쇄는 달라집니다. PokeNow는 체육관·포켓스톱 위치를 공개하지 않습니다.',
    sources: [
      { label: '오클랜드 교통', url: 'https://at.govt.nz/', kind: 'transit' },
      { label: '오클랜드 라이브', url: 'https://www.aucklandlive.co.nz/', kind: 'civic' },
      POKEMON_GO_NEWS,
    ],
    lastVerified: VERIFIED,
    indexable: true,
  },

  chancay: {
    hotspotId: 'chancay',
    overview:
      '찬카이(Chancay)는 리마 북쪽의 해안 지구로, 교회, 야자수, 낮은 주변 건물이 있는 팔각형 아르마스 광장(Plaza de Armas)을 중심으로 형성되어 있습니다. 이 마을의 경제는 오랫동안 어업과 항구와 연결되어 왔습니다.',
    selectionReason:
      '시간대 범위와 페루 중부 해안의 기존 PokeNow 사용자를 위해 포함했습니다. 주요 Pokémon GO 목적지로 소개하는 곳은 아닙니다.',
    accessNotes: [
      '아르마스 광장은 공개 공간입니다. 항구와 산업 지역은 출입이 제한됩니다.',
      '해안 도로와 마을 중심가는 걸을 만하지만 일부 인도는 고르지 않습니다.',
      '겨울에는 해안 안개와 이슬비가 흔하고, 여름에는 자외선 차단이 중요합니다.',
    ],
    transitNotes: [
      '시외 버스와 콤비(combi)가 찬카이와 리마를 잇습니다. 이동은 도로뿐입니다.',
      '마을에는 지하철이나 철도가 없으므로 범아메리카나(Panamericana) 도로 정체를 감안하세요.',
    ],
    localPlayNotes: [
      '페루는 연중 UTC-5를 쓰고 서머타임을 시행하지 않습니다.',
      '붐비는 교통 지역에서는 귀중품을 보이지 않게 하고 평소 도시에서처럼 주의하세요.',
      '해안 기후는 온화하지만 습합니다. 사막보다 휴대폰 과열 문제는 덜합니다.',
    ],
    eventNotes: [
      '현지 시각 이벤트는 페루의 고정 UTC-5 시계를 따르며, 연중 일부 기간에는 뉴욕의 서머타임 일정과 다릅니다.',
      '날짜는 공식 피드에서 확인하세요. PokeNow는 이곳의 현지 이벤트 운영을 확인할 수 없습니다.',
    ],
    communityNotes: [
      '캠프파이어는 공식 레이드 탐색 도구입니다. PokeNow의 커뮤니티 디렉터리에는 현재 확인된 찬카이 등록이 없습니다.',
    ],
    nearbyComparison:
      '상파울루는 찬카이보다 두 시간 앞서고 지하철이 받치는 중심 회랑이 있습니다. 찬카이는 도로로만 닿는 작은 해안 마을이며 공개 문서가 훨씬 적습니다.',
    limitationsNote:
      '찬카이에 대해 검증 가능한 공개 영어 Pokémon GO 문서는 제한적입니다. PokeNow는 기존 사용자와 시간대 범위(UTC-5, 서머타임 없음)를 위해 이 성지를 계속 접근 가능하게 두지만, 더 강한 현지 문서가 검증될 때까지 검색 색인에서 제외합니다.',
    sources: [
      { label: '페루 대외무역관광부', url: 'https://www.gob.pe/mincetur', kind: 'civic' },
      { label: '페루 트래블', url: 'https://www.peru.travel/', kind: 'civic' },
    ],
    lastVerified: VERIFIED,
    indexable: false,
  },

  larissa: {
    hotspotId: 'larissa',
    overview:
      '라리사(Larissa)는 그리스 중부 테살리아의 주도로, 중앙 광장(켄트리키 플라티아, 시장 사프카스 광장이라고도 함)을 중심으로 합니다. 광장에서 보행 쇼핑 거리가 방사형으로 뻗고, 철도역은 중심가 서쪽에 있습니다.',
    selectionReason:
      '시간대 범위와 그리스 중부의 기존 PokeNow 사용자를 위해 포함했습니다. 주요 Pokémon GO 목적지로 소개하는 곳은 아닙니다.',
    accessNotes: [
      '중앙 광장과 주변 보행 거리는 공개 공간이며 평평합니다.',
      '철도역은 중심가 서쪽으로 걸을 만한 거리지만 붐비는 도로를 건너야 합니다.',
      '여름 오후는 덥습니다. 카페와 그늘진 아케이드가 실용적인 휴식처입니다.',
    ],
    transitNotes: [
      '아스티코 KTEL 시내 버스가 중심가와 주변 동네를 운행합니다.',
      '라리사 철도역은 지역·시외 열차와 연결됩니다. 광장까지는 걸어서 간단하지만 그대로 노출됩니다.',
    ],
    localPlayNotes: [
      '그리스는 동유럽 시간(UTC+2)과 서머타임(UTC+3)을 따릅니다.',
      '도시는 늦게 걷고 식사합니다. 여름에는 정오보다 저녁이 더 활기찹니다.',
      '역과 시장 거리 주변에서는 평소 도시에서처럼 주의하세요.',
    ],
    eventNotes: [
      '라리사는 스페인의 서머타임 일정을 함께 쓰지만 겨울과 여름 모두 한 시간 앞섭니다.',
      '날짜는 공식 피드에서 확인하세요. PokeNow는 이곳의 현지 이벤트 운영을 확인할 수 없습니다.',
    ],
    communityNotes: [
      '캠프파이어는 공식 레이드 탐색 도구입니다. PokeNow의 커뮤니티 디렉터리에는 현재 확인된 라리사 등록이 없습니다.',
    ],
    nearbyComparison:
      '이즈미르는 PokeNow의 다른 동부 지중해 성지입니다. 연중 UTC+3을 유지하므로 여름에는 라리사와 같지만 겨울에는 한 시간 앞섭니다.',
    limitationsNote:
      '라리사에 대해 검증 가능한 공개 영어 Pokémon GO 문서는 제한적입니다. PokeNow는 기존 사용자와 시간대 범위(Europe/Athens)를 위해 이 성지를 계속 접근 가능하게 두지만, 더 강한 현지 문서가 검증될 때까지 검색 색인에서 제외합니다.',
    sources: [
      { label: '라리사 시청', url: 'https://www.larissa-dimos.gr/', kind: 'civic' },
      { label: '비짓 그리스', url: 'https://www.visitgreece.gr/', kind: 'civic' },
    ],
    lastVerified: VERIFIED,
    indexable: false,
  },

  'izmir-bornova': {
    hotspotId: 'izmir-bornova',
    overview:
      '보르노바(Bornova)는 이즈미르 북동부의 지구로, 에게 대학과 보르노바 메트로 역 주변의 번화한 상업 중심지가 있습니다. 학생 거리, 카페, 주거 블록이 지하철 환승역과 섞여 있습니다.',
    selectionReason:
      '시간대 범위와 이즈미르 지역의 기존 PokeNow 사용자를 위해 포함했습니다. 주요 Pokémon GO 목적지로 소개하는 곳은 아닙니다.',
    accessNotes: [
      '지하철역과 주변 거리는 공개 공간입니다. 대학 캠퍼스는 자체 출입 규칙이 있습니다.',
      '지구는 일부 언덕이 있어 지도상 짧은 거리도 경사를 포함할 수 있습니다.',
      '여름 더위가 상당합니다. 걷기에는 저녁이 더 편안합니다.',
    ],
    transitNotes: [
      '이즈미르 메트로 M1선이 보르노바에 서며 지구와 도심을 잇습니다.',
      'ESHOT 버스가 주변 동네와 대학가를 운행합니다.',
    ],
    localPlayNotes: [
      '튀르키예는 연중 UTC+3을 쓰고 서머타임을 시행하지 않습니다.',
      '학기 중에는 학생으로 붐비고 여름에는 한산해집니다.',
      '지하철 출구와 시장 거리 주변에서는 평소 도시에서처럼 주의하세요.',
    ],
    eventNotes: [
      '보르노바의 고정 UTC+3 시계는 여름에는 라리사와 같지만 겨울에는 그리스보다 한 시간 앞섭니다.',
      '날짜는 공식 피드에서 확인하세요. PokeNow는 이곳의 현지 이벤트 운영을 확인할 수 없습니다.',
    ],
    communityNotes: [
      '캠프파이어는 공식 레이드 탐색 도구입니다. PokeNow의 커뮤니티 디렉터리에는 현재 확인된 보르노바 등록이 없습니다.',
    ],
    nearbyComparison:
      '라리사는 같은 넓은 지역에서 가장 가까운 PokeNow 성지입니다. 둘 다 문서가 제한적인 지역 도시지만 겨울 시계가 한 시간 다릅니다.',
    limitationsNote:
      '보르노바에 대해 검증 가능한 공개 영어 Pokémon GO 문서는 제한적입니다. PokeNow는 기존 사용자와 시간대 범위(UTC+3, 서머타임 없음)를 위해 이 성지를 계속 접근 가능하게 두지만, 더 강한 현지 문서가 검증될 때까지 검색 색인에서 제외합니다.',
    sources: [
      { label: '이즈미르 메트로', url: 'https://www.izmirmetro.com.tr/', kind: 'transit' },
      { label: '이즈미르 대도시 지자체', url: 'https://www.izmir.bel.tr/', kind: 'civic' },
      { label: 'ESHOT 버스', url: 'https://www.eshot.gov.tr/', kind: 'transit' },
    ],
    lastVerified: VERIFIED,
    indexable: false,
  },
};

/** Korean translations of short `spot.note` highlights on hotspot pages. */
export const KO_SPOT_NOTES: Readonly<Record<string, string>> = {
  'rose-bowl': 'Pokémon GO Tour: 로스앤젤레스 개최 장소입니다.',
  'seville-setas': '세비야는 2022 Pokémon GO Safari Zone을 개최했습니다.',
};
