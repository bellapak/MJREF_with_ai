// =====================================================
// refboard - app.js (Data Loss Fixed & Performance Optimized & Link UI Updated)
// =====================================================


// MJREF 콘텐츠 영역 > 공통 분석 > 영역별 분석 > 비주얼 분석 (2026-10-23)
// 영역 태그는 한 레퍼런스에 여러 개 부여 가능. 영역 간 OR, 독립 필터 축 간 AND.
const CONTENT_AREAS=[
  {id:'ad',name:'광고·캠페인',short:'광고',code:'AD',desc:'광고 소재와 캠페인 설득 구조',keys:['strategy','journey','offer','cta']},
  {id:'brand',name:'브랜드·BX',short:'브랜드',code:'BX',desc:'브랜드 세계관과 자산',keys:['brandAsset','strategy','audienceRelation']},
  {id:'creator',name:'인플루언서',short:'인플루언서',code:'CR',desc:'크리에이터·협업·반응 분석',keys:['creatorType','partnership','creatorFormat','trustSignal','audienceResponse','audienceRelation']},
  {id:'social',name:'SNS·커뮤니티',short:'SNS',code:'SO',desc:'일상 게시물·팬덤·참여',keys:['socialMechanic','audienceResponse','narrative']},
  {id:'editorial',name:'정보·에디토리얼',short:'에디토리얼',code:'ED',desc:'아티클·교육·콘텐츠 큐레이션',keys:['editorialType','narrative']},
  {id:'commerce',name:'커머스·제품',short:'커머스',code:'CM',desc:'제품 소개·판매·리뷰',keys:['journey','offer','strategy']},
  {id:'space',name:'공간·경험',short:'공간',code:'SP',desc:'팝업·전시·오프라인 경험',keys:['experienceType','narrative']},
  {id:'culture',name:'문화·공연',short:'문화·공연',code:'CU',desc:'공연 콘텐츠·팬덤·굿즈',keys:['cultureFocus','audienceRelation','narrative']}
];
const AREA_VALUES=CONTENT_AREAS.map(x=>x.name);
const COMMON_FACET_KEYS=['objective','contentRole','contentFormat','tone','channel','industry'];
const STRATEGY_FACET_KEYS=['strategy','journey','offer']; // 기존 의미를 보존하는 호환 키
const VISUAL_FACET_KEYS=['color','visual'];
const SPECIALTY_FACET_KEYS=[...new Set(CONTENT_AREAS.flatMap(x=>x.keys))];
const PRIMARY_FACET_KEYS=['contentArea',...new Set([...COMMON_FACET_KEYS,...SPECIALTY_FACET_KEYS,...VISUAL_FACET_KEYS])];
const LEGACY_FACET_KEYS=['purpose','benefit','layout','composition','subject','appeal','season','motion'];
const PRIMARY_OPEN_KEYS=['objective','contentRole','creatorType','partnership','color'];
const activeAreaFilters=new Set();
const editorFacetDrafts={};
function specialtyKeysForAreas(areas){return [...new Set(CONTENT_AREAS.filter(a=>areas.includes(a.name)).flatMap(a=>a.keys))];}

const FACETS={
  contentArea:AREA_VALUES,
  contentFormat:['이미지·포스터','캐러셀·슬라이드','숏폼 영상','롱폼 영상','라이브·스트리밍','텍스트·아티클','오디오·팟캐스트','웹·인터랙션','오프라인·공간','기타'],
  narrative:['강한 첫 장면','질문·문제 제시','문제→해결','전후 비교','과정·기록','경험·브이로그','반전·스토리','정보·리스트','시각 중심','기타'],
  creatorType:['일상·라이프스타일','뷰티·패션','리빙·홈케어','정보·전문가','리뷰·추천','엔터테인먼트·밈','아티스트·공연','캐릭터·버추얼','커뮤니티·취향','기타'],
  partnership:['자발적 언급','제품 제공·시딩','유료 협찬·광고','앰배서더','공동 제작','브랜드 콜라보','어필리에이트·추천 코드','브랜드 자체 크리에이터','협업 여부 미확인'],
  creatorFormat:['루틴·브이로그','언박싱·하울','실사용 리뷰','비교·추천','사용법·튜토리얼','챌린지·트렌드','정보·팁','스토리텔링','라이브·Q&A','현장·행사 기록','기타'],
  trustSignal:['실사용 과정 노출','구체적인 장단점 언급','장기 사용 맥락','전문성·근거 제시','광고·협찬 표시 확인','솔직한 경험담','댓글 질문 응답','검증 가능한 근거','확인 어려움'],
  audienceResponse:['공감·경험 공유','질문·문의','친구 태그·추천','저장·공유 언급','구매 의향 표현','비판·의심 반응','팬덤 대화','반응 정보 없음'],
  audienceRelation:['팬덤 형성','친근한 일상 교류','전문성 기반 신뢰','고객 교육','참여 유도','브랜드 커뮤니티','단방향 공지','기타'],
  socialMechanic:['일상 공유','질문·투표','댓글 참여','밈·트렌드 활용','챌린지·UGC','커뮤니티 대화','저장·공유 유도','시리즈 연재','기타'],
  brandAsset:['브랜드 메시지','브랜드 스토리','캐릭터·세계관','로고·비주얼 아이덴티티','브랜드 캠페인','브랜드 경험','커뮤니티·팬덤','브랜드 보이스','기타'],
  editorialType:['인터뷰','케이스 스터디','뉴스·이슈','정보 요약','교육·튜토리얼','비교·분석','스토리·에세이','큐레이션·추천','리포트·데이터','기타'],
  experienceType:['팝업·전시','오프라인 이벤트','매장·VMD','공간·건축','패키지·언박싱','체험·인터랙션','UI·디지털 경험','굿즈·피지컬','기타'],
  cultureFocus:['공연 포스터','티저·트레일러','캐스트·배우 콘텐츠','공연 리뷰','관객 참여·팬덤','굿즈·MD','프로그램북·인쇄물','현장·공간','문화 프로젝트','기타'],
  objective:['브랜드 인지도 확대','브랜드 이미지 구축','제품·서비스 소개','고객 관심·참여 유도','사이트·매장 유입','구매·전환 유도','재구매·고객 유지','팬덤·관계 형성'],
  strategy:['열망형','기술형','사회적 증거형','가격 인식형','문제 해결형','희소성·긴급성','호기심·반전','유머·밈','스토리텔링','세계관·캐릭터','참여·UGC'],
  journey:['인지','관심·탐색','비교·고려','구매·전환','사용·경험','재구매·추천'],
  offer:['가격 할인','정액 할인','쿠폰','무료배송','증정품/GWP','1+1/번들','적립/포인트','멤버십','한정/선착순','체험/샘플','성능/효능','편의성','기타/없음'],
  contentRole:['시선 끌기/후킹','브랜드 소개','제품 소개','교육·정보 제공','사용법·튜토리얼','비교·리뷰','후기·사회적 증거','참여·커뮤니티','프로모션 안내','전환·CTA','고객 관계 유지'],
  tone:['위트/유머','도발적','친근함','담백함','전문적','감성적','직설적','고급스러움','실험적'],
  channel:['인스타그램 피드','인스타그램 릴스','인스타그램 스토리','틱톡','유튜브','핀터레스트','자사몰·랜딩','배너·광고','이메일·CRM','오프라인·인쇄','패키지','기타'],
  industry:['생활용품','뷰티/퍼스널케어','패션','식품/음료','리빙/인테리어','테크','문화/공연','기타'],
  color:['레드','오렌지','옐로','그린','민트','블루','퍼플','핑크','브라운','베이지','화이트','그레이','블랙','멀티컬러'],
  visual:['미니멀','맥시멀','레트로/빈티지','키치/위트','럭셔리','에디토리얼','실험적/초현실','일러스트','3D/CG','타이포그래피','포토그래픽'],
  // Legacy classification keys: persisted and searchable, hidden from primary filter UI.
  purpose:['광고','SNS 콘텐츠','상세페이지','랜딩페이지','패키지','브랜딩/BX','오프라인/VMD','UI/UX','굿즈','기타'],
  benefit:['가격 할인','정액 할인','쿠폰','무료배송','증정품/GWP','1+1/번들','적립/포인트','멤버십','한정/선착순','체험/샘플','성능/효능','편의성','기타/없음'],
  layout:['중앙 정렬','좌우 분할','그리드','비대칭','콜라주','풀블리드','카드형','큰 타이포','여백 중심','정보 밀집'],
  composition:['정면','탑뷰/플랫레이','클로즈업','매크로','아이레벨','로우앵글','인물 중심','제품 단독','사용 장면'],
  subject:['제품','인물','캐릭터','타이포그래피','공간/인테리어','자연','소품','음식','패키지','UI 화면'],
  appeal:['문제 해결','기능/성능','가격/가치','사회적 증거','열망/라이프스타일','희소성/긴급성','호기심/반전','유머/밈','감성/스토리'],
  cta:['구매 유도','탐색/더보기','가입/구독','참여/응모','저장/공유','방문/예약','CTA 없음'],
  season:['신제품 출시','시즌 세일','봄','여름','가을','겨울','설날','추석','발렌타인','크리스마스','블랙프라이데이','상시 운영'],
  motion:['영상 해당 없음','실사','모션그래픽','스톱모션','제품 데모','브이로그','인터뷰','애니메이션','텍스트 애니메이션','숏폼 트렌드']
};
const FACET_NAMES={contentArea:'분석 분야',contentFormat:'콘텐츠 형식',narrative:'이야기 전개',creatorType:'크리에이터 유형',partnership:'브랜드 협업 관계',creatorFormat:'크리에이터 콘텐츠 형식',trustSignal:'신뢰·진정성 단서',audienceResponse:'관찰된 오디언스 반응',audienceRelation:'오디언스 관계',socialMechanic:'참여·확산 방식',brandAsset:'브랜드 자산·표현',editorialType:'에디토리얼 유형',experienceType:'공간·경험 유형',cultureFocus:'문화·공연 소재',objective:'활용 목적',strategy:'마케팅 전략',journey:'고객 여정',offer:'프로모션·혜택',contentRole:'콘텐츠 역할',tone:'표현 톤',channel:'적용 채널·매체',industry:'업종',color:'색상군',visual:'비주얼 스타일',purpose:'기존 용도',benefit:'기존 혜택',layout:'레이아웃',composition:'촬영·구도',subject:'주요 피사체',appeal:'기존 카피 소구',cta:'CTA 유형',season:'시즌·이벤트',motion:'영상 스타일'};
let facetFilters={};let classificationFilter='all';
// Never strip future AI values or unknown classification keys from saved records.
function cleanFacets(value){
  const result={};
  if(value&&typeof value==='object'&&!Array.isArray(value)){
    for(const [key,raw] of Object.entries(value)){
      if(key==='hex')continue;
      if(Array.isArray(raw))result[key]=[...new Set(raw.filter(v=>typeof v==='string'&&v.trim()).map(v=>v.trim()))];
    }
  }
  for(const key of Object.keys(FACETS))if(!Array.isArray(result[key]))result[key]=[];
  return result;
}
const COLOR_SWATCHES={'레드':'#EA4045','오렌지':'#F28B35','옐로':'#F2C84B','그린':'#4DAD69','민트':'#58C8B9','블루':'#3A85E8','퍼플':'#8755CB','핑크':'#ED80B3','브라운':'#986C4A','베이지':'#CBB99C','화이트':'#F5F5F5','그레이':'#95999F','블랙':'#202124','멀티컬러':'linear-gradient(120deg,#ef5050,#f3d453,#58bd8c,#487de9,#a25cdb)'};
const FACET_GROUPS={color:[['컬러 계열',['레드','오렌지','옐로','그린','민트','블루','퍼플','핑크']],['뉴트럴',['브라운','베이지','화이트','그레이','블랙']],['복합',['멀티컬러']]],visual:[['표현 분위기',['미니멀','맥시멀','레트로/빈티지','키치/위트','럭셔리','에디토리얼','실험적/초현실']],['비주얼 제작 방식',['일러스트','3D/CG','타이포그래피','포토그래픽']]]};
const FACET_DESCRIPTIONS={
 contentArea:'한 콘텐츠가 여러 분야에 속할 수 있습니다. 분석 분야를 선택하면 전용 태그가 나타납니다.',
 contentFormat:'실제로 보이는 발행·표현 형식',narrative:'콘텐츠 서사의 전개 구조',creatorType:'주로 다루는 관심사와 전문영역',partnership:'실제 확인 가능한 협업 방식만 선택',creatorFormat:'크리에이터가 사용한 콘텐츠 기법',trustSignal:'확인되는 근거만 체크하며 진정성을 단정하지 않습니다',audienceResponse:'댓글 등 실제 관찰한 반응만 기록합니다. 지표를 추정하지 않습니다',audienceRelation:'콘텐츠가 형성하는 관계',socialMechanic:'참여를 이끌어내는 구체적인 장치',brandAsset:'브랜드의 고유한 시각·언어 자산',editorialType:'콘텐츠가 정보를 전달하는 방식',experienceType:'공간에서 발생하는 경험 종류',cultureFocus:'공연·문화 분야의 주제',
 objective:'레퍼런스의 마케팅 활용 목표',strategy:'어떤 논리로 고객을 설득하는가',journey:'고객 행동의 어느 단계에 해당하는가',offer:'고객에게 제시되는 혜택',contentRole:'콘텐츠가 수행하는 구체적 역할',tone:'콘텐츠의 말투와 표현 성격',channel:'어떤 채널과 매체에 응용할 수 있는가',industry:'산업군별 레퍼런스',
 color:'시각적으로 눈에 띄는 주요 색상 · HEX는 별도 입력',visual:'표현 분위기와 제작 매체를 각각 선택할 수 있습니다.'
};
// Compatibility bridge: infer only directly-supported legacy tags. Original tags always remain intact.
const LEGACY_PURPOSE_AREA={'광고':'광고·캠페인','SNS 콘텐츠':'SNS·커뮤니티','상세페이지':'커머스·제품','랜딩페이지':'커머스·제품','패키지':'커머스·제품','브랜딩/BX':'브랜드·BX','오프라인/VMD':'공간·경험','UI/UX':'공간·경험','굿즈':'커머스·제품'};
const LEGACY_APPEAL_STRATEGIES={'문제 해결':'문제 해결형','기능/성능':'기술형','가격/가치':'가격 인식형','사회적 증거':'사회적 증거형','열망/라이프스타일':'열망형','희소성/긴급성':'희소성·긴급성','호기심/반전':'호기심·반전','유머/밈':'유머·밈','감성/스토리':'스토리텔링'};
function migrateDecisionFacets(facets){
  const f=cleanFacets(facets);
  if(!f.contentArea.length && f.purpose.length){f.contentArea=[...new Set(f.purpose.map(v=>LEGACY_PURPOSE_AREA[v]).filter(Boolean))];}
  if(!f.strategy.length){ f.strategy=[...new Set((f.appeal||[]).map(v=>LEGACY_APPEAL_STRATEGIES[v]).filter(Boolean))]; }
  if(!f.offer.length && f.benefit.length){ f.offer=[...f.benefit]; }
  if(!f.objective.length && f.purpose.includes('브랜딩/BX')){ f.objective=['브랜드 이미지 구축']; }
  return f;
}
function migrateDecisionFacetsOnItems(){
  let changed=0;
  items.forEach(it=>{
    const before=JSON.stringify(it.facets||{});
    const migrated=migrateDecisionFacets(it.facets);
    it.facets={...migrated,hex:it.facets?.hex||''};
    if(JSON.stringify(it.facets)!==before)changed++;
  });
  return changed;
}
function facetVisibleOptions(key,selected=[]){
  const options=FACETS[key]||[];
  // Values emitted by a different Apps Script taxonomy stay editable, not invisible.
  return [...options,...(selected||[]).filter(v=>!options.includes(v))];
}
function facetOptionHTML(key,v,checked,prefix){const swatch=key==='color'?`<i class="ref-swatch" style="background:${COLOR_SWATCHES[v]||'#888'}"></i>`:'';const onchange=key==='contentArea'?` onchange="updateDomainEditor('${prefix}')"`:'';return `<label class="facet-choice${key==='contentArea'?' area-choice':''}"><input type="checkbox" data-facet="${key}" data-prefix="${prefix}" value="${esc(v)}" ${checked?'checked':''}${onchange}><span>${swatch}${esc(v)}</span></label>`;}
function facetGroupContent(key,options,selected,prefix){
  if(!FACET_GROUPS[key])return `<div class="facet-chips">${options.map(v=>facetOptionHTML(key,v,selected.includes(v),prefix)).join('')}</div>`;
  const groups=FACET_GROUPS[key];
  const grouped=new Set(groups.flatMap(([,opts])=>opts));
  const unknown=options.filter(v=>!grouped.has(v));
  return groups.map(([name,subset])=>`<div class="facet-choice-group"><div class="facet-choice-group-title">${name}</div><div class="facet-chips">${subset.map(v=>facetOptionHTML(key,v,selected.includes(v),prefix)).join('')}</div></div>`).join('')+(unknown.length?`<div class="facet-choice-group"><div class="facet-choice-group-title">추가 태그</div><div class="facet-chips">${unknown.map(v=>facetOptionHTML(key,v,selected.includes(v),prefix)).join('')}</div></div>`:'');
}
function facetFieldsBlockHTML(keys,prefix,selected){return keys.map(key=>`<section class="facet-field"><div class="facet-heading">${FACET_NAMES[key]}</div>${FACET_DESCRIPTIONS[key]?`<div class="facet-description">${FACET_DESCRIPTIONS[key]}</div>`:''}${facetGroupContent(key,facetVisibleOptions(key,selected[key]),selected[key],prefix)}</section>`).join('');}
function renderSpecialtyEditorSections(prefix,facets){
  const keys=specialtyKeysForAreas(facets.contentArea||[]);
  if(!keys.length) return '<div class="facet-domain-hint">위에서 분석 분야를 고르면 광고·크리에이터·브랜드·문화 등 해당 분야의 전용 분석 태그가 나타납니다.</div>';
  return `<section class="facet-section specialized-facets"><div class="facet-section-title">분야별 심화 분석</div><div class="facet-section-description">선택한 분석 분야에 필요한 질문만 표시합니다. 해당 분야만으로 성과가 자동 추정되지는 않습니다.</div>${facetFieldsBlockHTML(keys,prefix,facets)}</section>`;
}
function facetFieldsHTML(prefix,values={}){
  const selected=cleanFacets(values);selected.hex=values?.hex||'';
  editorFacetDrafts[prefix]={...selected};
  const legacyCount=LEGACY_FACET_KEYS.reduce((sum,key)=>sum+(selected[key]?.length||0),0);
  return `<section class="facet-section domain-editor-section"><div class="facet-section-title">01. 콘텐츠 분석 분야 <small>복수 선택</small></div><div class="facet-section-description">광고, 브랜드, 인플루언서, SNS, 공연 등 최상위 분야를 먼저 분류합니다.</div><div class="editor-domain-grid">${facetGroupContent('contentArea',facetVisibleOptions('contentArea',selected.contentArea),selected.contentArea,prefix)}</div></section>`+
  `<section class="facet-section"><div class="facet-section-title">02. 공통 분석</div><div class="facet-section-description">모든 분야에서 공통으로 비교할 수 있는 기준</div>${facetFieldsBlockHTML(COMMON_FACET_KEYS,prefix,selected)}</section>`+
  `<div id="${prefix}-specialized-fields">${renderSpecialtyEditorSections(prefix,selected)}</div>`+
  `<section class="facet-section"><div class="facet-section-title">비주얼 분석</div>${facetFieldsBlockHTML(VISUAL_FACET_KEYS,prefix,selected)}</section>`+
  `<section class="facet-field"><div class="facet-heading">대표 색상 HEX</div><input class="detail-input" id="${prefix}-hex" placeholder="#3B82F6" value="${esc(values?.hex||'')}"></section>`+
  (legacyCount?`<div class="facet-legacy-hint">이전 분류 ${legacyCount}개를 호환 보존합니다. 보이지 않는 태그는 수정해도 삭제되지 않습니다.</div>`:'');
}
function readEditorSelections(prefix){
  const result={...cleanFacets(editorFacetDrafts[prefix]||{})};
  const keys=new Set([...document.querySelectorAll(`[data-prefix="${prefix}"][data-facet]`)].map(el=>el.dataset.facet));
  for(const key of keys){result[key]=[...document.querySelectorAll(`[data-prefix="${prefix}"][data-facet="${key}"]:checked`)].map(x=>x.value);}
  return result;
}
function updateDomainEditor(prefix){
  const selected=readEditorSelections(prefix);
  editorFacetDrafts[prefix]=selected;
  const target=$(prefix+'-specialized-fields');if(target)target.innerHTML=renderSpecialtyEditorSections(prefix,selected);
}
function readFacetFields(prefix,base={}){
  const result={...cleanFacets(base),...readEditorSelections(prefix)};
  result.hex=($(prefix+'-hex')?.value||'').trim().toUpperCase();
  if(result.hex&&!/^#[0-9A-F]{6}$/.test(result.hex)){showToast('대표 색상은 #RRGGBB 형식으로 입력하세요.','error');result.hex=base?.hex||'';}
  return result;
}
function renderFacetFilterCollection(rootId,keys){
  const root=$(rootId);if(!root)return;
  const openKeys=new Set([...root.querySelectorAll('details[open]')].map(d=>d.dataset.key));
  root.innerHTML=keys.map(key=>{
    const values=[...new Set([...FACETS[key],...referenceItems().flatMap(it=>it.facets?.[key]||[]).filter(v=>typeof v==='string')])];
    const groups=FACET_GROUPS[key]||[['',values]];
    const grouped=new Set(groups.flatMap(([,arr])=>arr));
    const extras=values.filter(v=>!grouped.has(v));
    const allGroups=[...groups,...(extras.length?[['추가 태그',extras]]:[])];
    return `<details class="facet-filter" data-key="${key}" ${(openKeys.has(key)||(!root.dataset.initialized&&PRIMARY_OPEN_KEYS.includes(key)))?'open':''}><summary>${FACET_NAMES[key]} <small id="facet-count-${key}"></small></summary>${FACET_DESCRIPTIONS[key]?`<div class="facet-filter-desc">${FACET_DESCRIPTIONS[key]}</div>`:''}${allGroups.map(([groupName,opts])=>`<div class="facet-filter-group">${groupName?`<div class="facet-filter-group-title">${groupName}</div>`:''}<div class="facet-filter-options">${opts.map(v=>`<label>${key==='color'?`<i class="ref-swatch" style="background:${COLOR_SWATCHES[v]||'#888'}"></i>`:''}<input type="checkbox" data-filter-facet="${key}" value="${esc(v)}" ${facetFilters[key]?.includes(v)?'checked':''}>${esc(v)}</label>`).join('')}</div></div>`).join('')}</details>`;
  }).join('');
  root.dataset.initialized='1';
  root.querySelectorAll('input').forEach(el=>el.onchange=()=>{const k=el.dataset.filterFacet;const set=new Set(facetFilters[k]||[]);el.checked?set.add(el.value):set.delete(el.value);facetFilters[k]=[...set];renderBoard();updateFacetFilterCounts();});
}
// 콘텐츠 분석 분야 집계는 저장된 일반 레퍼런스 1개 = 1건을 기준으로 합니다.
// 분야별 합계는 복수 태그로 인해 전체 건수보다 클 수 있고, 분야 미지정은 별도로 집계합니다.
const CONTENT_AREA_UNASSIGNED='__refboard_unassigned_area__';
function itemContentAreas(it){
  const raw=it?.facets?.contentArea;
  return Array.isArray(raw)?[...new Set(raw.filter(v=>typeof v==='string'&&v.trim()).map(v=>v.trim()))]:[];
}
function contentAreaCountSummary(source){
  const counts=new Map();let assigned=0,unassigned=0,multiple=0,assignments=0;
  for(const it of source){
    const areas=itemContentAreas(it);
    if(areas.length)assigned++;else unassigned++;
    if(areas.length>1)multiple++;
    assignments+=areas.length;
    for(const value of areas)counts.set(value,(counts.get(value)||0)+1);
  }
  return {total:source.length,assigned,unassigned,multiple,assignments,counts};
}
function renderAreaSelector(){
  const root=$('area-selector');if(!root)return;
  // 탐색 필터/검색어가 적용되어도 '분야 자체'는 제외한 결과로 분류 건수를 계산합니다.
  // 따라서 각 분야의 숫자는 클릭했을 때 볼 수 있는 콘텐츠 수와 일치합니다.
  const scope=filteredItems({ignoreArea:true});
  const scoped=contentAreaCountSummary(scope);
  const refs=referenceItems();
  const all=contentAreaCountSummary(refs);
  const allActive=activeAreaFilters.size===0;
  const knownNames=new Set(CONTENT_AREAS.map(a=>a.name));
  const knownButtons=CONTENT_AREAS.map(a=>{
    const active=activeAreaFilters.has(a.name);
    return `<button type="button" data-area-value="${esc(a.name)}" class="area-nav-item${active?' is-active':''}" aria-pressed="${active}" title="${esc(a.desc)}"><span class="area-nav-code">${a.code}</span><span class="area-nav-name">${esc(a.short)}</span><small>${scoped.counts.get(a.name)||0}</small></button>`;
  }).join('');
  // 새로운 Code.gs taxonomy 또는 옛 AI 태그라도 저장값 자체를 숨기지 않습니다.
  const extra=[...scoped.counts.keys()].filter(name=>!knownNames.has(name)).sort((a,b)=>a.localeCompare(b,'ko'));
  const extraButtons=extra.map(name=>{
    const active=activeAreaFilters.has(name);
    return `<button type="button" data-area-value="${esc(name)}" class="area-nav-item area-nav-extra${active?' is-active':''}" aria-pressed="${active}" title="기존 데이터에 저장된 별도 분석 분야"><span class="area-nav-code">기존 태그</span><span class="area-nav-name">${esc(name)}</span><small>${scoped.counts.get(name)||0}</small></button>`;
  }).join('');
  // 다른 필터에 의해 현재 범위에서 0건이 되더라도 선택 중인 태그는 유지해서 해제가 가능해야 합니다.
  const hiddenSelected=[...activeAreaFilters].filter(name=>name!==CONTENT_AREA_UNASSIGNED&&!knownNames.has(name)&&!scoped.counts.has(name));
  const hiddenButtons=hiddenSelected.map(name=>`<button type="button" data-area-value="${esc(name)}" class="area-nav-item area-nav-extra is-active" aria-pressed="true"><span class="area-nav-code">기존 태그</span><span class="area-nav-name">${esc(name)}</span><small>0</small></button>`).join('');
  const unassignedActive=activeAreaFilters.has(CONTENT_AREA_UNASSIGNED);
  root.innerHTML=`<button type="button" class="area-nav-all${allActive?' is-active':''}" aria-pressed="${allActive}" onclick="clearAreaFilters()"><span>전체 분야</span><small>${scoped.total}</small></button>`+
    knownButtons+
    `<button type="button" data-area-value="${CONTENT_AREA_UNASSIGNED}" class="area-nav-item area-nav-unassigned${unassignedActive?' is-active':''}" aria-pressed="${unassignedActive}" title="저장은 되었지만 콘텐츠 분석 분야 태그가 없는 항목"><span class="area-nav-code">UNASSIGNED</span><span class="area-nav-name">분야 미지정</span><small>${scoped.unassigned}</small></button>`+
    extraButtons+hiddenButtons;
  root.querySelectorAll('[data-area-value]').forEach(button=>button.addEventListener('click',()=>toggleAreaFilter(button.dataset.areaValue)));
  const audit=$('area-count-audit');
  if(audit){
    const detailCount=items.length-refs.length;
    audit.replaceChildren();
    const top=document.createElement('div');top.className='area-audit-line';
    top.textContent=`저장된 미디어 콘텐츠 ${items.length}건 = 레퍼런스 ${refs.length}건 + 상세페이지 ${detailCount}건`;
    const second=document.createElement('div');second.className='area-audit-line';
    second.textContent=`레퍼런스 분야 지정 ${all.assigned}건 · 미지정 ${all.unassigned}건 · 복수 지정 ${all.multiple}건`;
    audit.append(top,second);
    if(scoped.total!==all.total){
      const scopedLine=document.createElement('div');scopedLine.className='area-audit-line';
      scopedLine.textContent=`현재 검색·다른 필터 대상 ${scoped.total}건`;
      audit.appendChild(scopedLine);
    }
  }
  const desc=$('area-selector-description');
  const labels=[...activeAreaFilters].map(v=>v===CONTENT_AREA_UNASSIGNED?'분야 미지정':v);
  if(desc)desc.textContent=allActive?'분야별 숫자는 복수 태그가 있을 때 중복 집계됩니다. 미지정 콘텐츠도 별도로 확인할 수 있어요.':`${labels.join(' + ')} · 분야끼리 OR 검색 (복수 선택)`;
}

function clearAreaFilters(){activeAreaFilters.clear();renderAreaSelector();renderFacetFilters();renderBoard();}
function toggleAreaFilter(value){
  if(activeAreaFilters.has(value))activeAreaFilters.delete(value);else activeAreaFilters.add(value);
  renderAreaSelector();renderFacetFilters();renderBoard();
}
function visibleSpecialtyKeys(){
  if(activeAreaFilters.size===0)return [...new Set(SPECIALTY_FACET_KEYS.filter(key=>(facetFilters[key]||[]).length))];
  return [...new Set([...specialtyKeysForAreas([...activeAreaFilters]),...SPECIALTY_FACET_KEYS.filter(key=>(facetFilters[key]||[]).length)])];
}
function renderFacetFilters(){
  renderAreaSelector();
  renderFacetFilterCollection('common-facet-filters',COMMON_FACET_KEYS);
  const specialized=visibleSpecialtyKeys();
  const specialSection=$('specialty-filter-section');if(specialSection)specialSection.hidden=!specialized.length;
  renderFacetFilterCollection('specialty-facet-filters',specialized);
  renderFacetFilterCollection('visual-facet-filters',VISUAL_FACET_KEYS);
  updateFacetFilterCounts();
}
function updateFacetFilterCounts(){for(const key of PRIMARY_FACET_KEYS){const node=$('facet-count-'+key);if(node)node.textContent=facetFilters[key]?.length?`${facetFilters[key].length}개 선택`:'';}}
function resetFacetFilters(){facetFilters={};classificationFilter='all';activeAreaFilters.clear();if($('classification-filter'))$('classification-filter').value='all';renderFacetFilters();renderBoard();}
function expandAllFacetTrees(open){document.querySelectorAll('.facet-filter-tree details').forEach(d=>d.open=open);}
function clearNavigatorFilters(){
  facetFilters={};classificationFilter='all';currentFilter='all';currentCatFilter=null;activeAreaFilters.clear();
  const field=$('search-input');if(field)field.value='';
  if($('classification-filter'))$('classification-filter').value='all';
  document.querySelectorAll('.sb-btn[data-filter]').forEach(b=>b.classList.toggle('active',b.dataset.filter==='all'));
  renderFacetFilters();renderBoard();
}
function removeFacetChip(key,value){
  facetFilters[key]=(facetFilters[key]||[]).filter(v=>v!==value);
  renderFacetFilters();renderBoard();
}
function renderNavigatorChips(){
  const target=$('active-filter-chips');if(!target)return;
  target.replaceChildren();
  const add=(label,callback)=>{const b=document.createElement('button');b.type='button';b.className='active-filter-chip';b.textContent=label+' ×';b.addEventListener('click',callback);target.appendChild(b);};
  [...activeAreaFilters].forEach(v=>add('분야 · '+(v===CONTENT_AREA_UNASSIGNED?'미지정':v),()=>toggleAreaFilter(v)));
  Object.entries(facetFilters).forEach(([k,vs])=>(vs||[]).forEach(v=>add(`${FACET_NAMES[k]||k} · ${v}`,()=>removeFacetChip(k,v))));
  if(currentFilter!=='all')add('유형 · '+({image:'이미지',video:'영상',carousel:'캐러셀',link:'링크'}[currentFilter]||currentFilter),()=>{currentFilter='all';document.querySelectorAll('.sb-btn[data-filter]').forEach(b=>b.classList.toggle('active',b.dataset.filter==='all'));renderBoard();});
  if(classificationFilter!=='all')add(classificationFilter==='classified'?'분류 완료':'미분류',()=>{classificationFilter='all';$('classification-filter').value='all';renderBoard();});
  const q=$('search-input')?.value.trim();if(q)add('검색 · '+q,()=>{$('search-input').value='';renderBoard();});
  const label=$('search-results-label');if(label)label.textContent=target.children.length?`${target.children.length}개 검색 조건 적용 중`:'전체 레퍼런스 탐색';
}
// 동일한 제목을 가진 별도 레퍼런스는 분류 태그만 공유합니다.
function normalizedReferenceTitle(title){const v=String(title||'').normalize('NFKC').replace(/\s+/g,' ').trim().toLocaleLowerCase();return (!v||['제목없음','untitled','image','붙여넣기 이미지'].includes(v))?'':v;}
function sameTitleReferences(title,excludeId){const key=normalizedReferenceTitle(title);const source=items.find(it=>it.id===excludeId);return key?items.filter(it=>it.id!==excludeId&&normalizedReferenceTitle(it.title)===key&&(!source||isDetailPageItem(it)===isDetailPageItem(source))):[];}
function isEmptyClassification(facets){return !Object.entries(facets||{}).some(([k,v])=>k!=='hex'&&Array.isArray(v)&&v.length>0)&&!facets?.hex;}
function matchingClassification(title,excludeId){return sameTitleReferences(title,excludeId).find(it=>!isEmptyClassification(it.facets))?.facets||null;}
function synchronizeTitleFacets(source){const duplicates=sameTitleReferences(source.title,source.id);for(const item of duplicates)item.facets={...cleanFacets(source.facets),hex:source.facets?.hex||''};return duplicates.length;}
function inheritTitleFacets(item){const existing=matchingClassification(item.title,item.id);if(existing&&isEmptyClassification(item.facets))item.facets={...cleanFacets(existing),hex:existing.hex||''};}
function isClassified(it){return Object.entries(it.facets||{}).some(([key,v])=>key!=='hex'&&Array.isArray(v)&&v.length>0);}
function legacyMemo(it){return [it.notes,it.visualNotes&&`[기존 비주얼 메모]\n${it.visualNotes}`,it.contentNotes&&`[기존 콘텐츠 메모]\n${it.contentNotes}`,it.caption&&`[기존 본문]\n${it.caption}`,it.imageCopy&&`[기존 이미지 카피]\n${it.imageCopy}`,it.hook&&`[기존 훅]\n${it.hook}`,it.cta&&`[기존 CTA]\n${it.cta}`].filter(Boolean).join('\n\n');}

const CAT_COLORS=['#ff6b35','#ff3b8b','#7b5cfa','#3b9eff','#3bfa8a','#ffd23b','#ff5555','#00d4d4','#ffaa3b','#c8f060'];
const DRIVE_SCOPE='https://www.googleapis.com/auth/drive';
const DRIVE_ROOT_FOLDER_NAME='refboard-assets';
const DRIVE_ASSET_FOLDER_NAME='assets';
const DRIVE_DATA_FILE_NAME='refboard-data.json';
const LS_KEY='refboard_v31_state';
const VISUAL_LS_KEY='refboard_visual_v1';
const VISUAL_DATA_FILE='refboard-visual-data.json';
const VISUAL_ASSET_FOLDER='visual-assets';
const GDRIVE_CLIENT_ID_KEY='refboard_google_client_id';
const GDRIVE_TOKEN_STORE_KEY='refboard_google_access_token_v36';
const GDRIVE_TOKEN_EXP_KEY='refboard_google_access_token_exp_v36';
const DELETED_DRIVE_IDS_KEY='refboard_deleted_drive_ids_v34';
const MANUAL_DRIVE_DIRTY_KEY='refboard_manual_drive_pending_v1';

let groups=[];
let categories=[];
let items=[];
let visualItems=[];
let visualFolders=[];
let visualFolderAssignments={};
let visualActiveFolderId='all';
let visualSelectedKeys=new Set();
let visualSelectedId=null;
let visualSelectedSource='visual';
let visualRenderJob=0;
let visualMediaObserver=null;
let visualMediaLookup=new WeakMap();
let visualDataFileId=null;
let visualAssetFolderId=null;
let copyNotes=[];
let copyEditingId=null;
let copyDriveLoading=false;
let collectionPage="references";
let modalAddCollection="references";
let currentFilter='all';
let currentCatFilter=null;
let currentSort='newest';
let currentView='grid';
let selectedId=null;
let pendingFile=null;
let pendingCarouselFiles=[];
let modalMode='single';
let modalSelectedCats=[];
let gdriveToken=null;
let gdriveTokenExpiresAt=0;
let driveSignInBusy=false;
let gdriveFolderId=null;
let gdriveAssetFolderId=null;
let gdriveDataFileId=null;
let aiSelectedIds=new Set();
let currentAiGroupFilter='';
let currentAiCatFilter='';
let renderTimer=null;
let boardRenderJob=0;
let objectUrlCache=new Map();
let objectBlobCache=new Map();
let objectUrlPromiseCache=new Map();
let thumbUrlPromiseCache=new Map();
let driveBlobPromiseCache=new Map();
let localBlobDbPromise=null;
let driveFetchActive=0;
let driveFetchQueue=[];
const DRIVE_FETCH_CONCURRENCY=6;
const CARD_THUMB_SIZE=192;
const PRIORITY_CARD_COUNT=12;
const DRIVE_THUMB_CACHE_PREFIX='drive-thumb:';
const LOCAL_MEDIA_DB_NAME='refboard-local-media-v1';
const LOCAL_MEDIA_STORE_NAME='media';
let state={items:[]};
const collapsedGroups = new Set(JSON.parse(localStorage.getItem('refboard_collapsed_groups')||'[]'));

const $=(id)=>document.getElementById(id);
const uid=(p='r')=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const esc=(s='')=>String(s).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const first=(...v)=>v.find(x=>x!==undefined&&x!==null&&x!=='')||'';

function showToast(msg,type=''){
  const t=$('toast'); if(!t){console.log(msg);return;}
  t.textContent=msg; t.className='show '+type;
  setTimeout(()=>{t.className='';},2200);
}

// 콘텐츠별 공개 성과 지표. 자동 수집/AI 추정이 아닌 사용자가 확인한 값만 기록합니다.
// null = 미입력, 0 = 실제 0회/0개. 이전 레퍼런스 데이터와도 호환됩니다.
function normalizeSocialCount(value){
  if(value === null || value === undefined || String(value).trim() === '') return null;
  const raw=String(value).replace(/,/g,'').trim();
  if(!/^\d+$/.test(raw)) return null;
  const n=Number(raw);
  return Number.isSafeInteger(n) && n>=0 ? n : null;
}
function normalizeSocialMetrics(raw={}){
  const source=raw && typeof raw==='object' && !Array.isArray(raw) ? raw : {};
  return {...source,
    views:normalizeSocialCount(source.views),
    likes:normalizeSocialCount(source.likes),
    comments:normalizeSocialCount(source.comments),
    recordedAt:typeof source.recordedAt==='string'?source.recordedAt:''
  };
}
function getItemSocialMetrics(raw={}){
  const source=raw.socialMetrics && typeof raw.socialMetrics==='object' ? raw.socialMetrics :
    (raw.engagement && typeof raw.engagement==='object'?raw.engagement:
    (raw.metrics && typeof raw.metrics==='object'?raw.metrics:{}));
  return normalizeSocialMetrics({
    ...source,
    views:source.views??raw.viewCount??raw.views??null,
    likes:source.likes??raw.likeCount??raw.likes??null,
    comments:source.comments??raw.commentCount??null
  });
}
function socialCountText(value){return value===null||value===undefined?'':Number(value).toLocaleString('ko-KR');}
function readSocialCount(id,label){
  const raw=$(id)?.value?.trim()??'';
  if(!raw)return null;
  if(!/^(?:\d{1,3}(?:,\d{3})+|\d+)$/.test(raw)){
    throw new Error(`${label}는 0 이상의 정수로 입력해 주세요. (예: 12,345)`);
  }
  const num=Number(raw.replace(/,/g,''));
  if(!Number.isSafeInteger(num)||num<0)throw new Error(`${label}가 입력 가능한 숫자 범위를 벗어났습니다.`);
  return num;
}
function collectSocialMetricInputs(prefix,existing={}){
  const previous=normalizeSocialMetrics(existing);
  const views=readSocialCount(`${prefix}-views`,'조회수');
  const likes=readSocialCount(`${prefix}-likes`,'좋아요 수');
  const comments=readSocialCount(`${prefix}-comments`,'댓글 수');
  const changed=previous.views!==views || previous.likes!==likes || previous.comments!==comments;
  return {...previous,views,likes,comments,
    recordedAt:changed?(views!==null||likes!==null||comments!==null?new Date().toISOString():''):previous.recordedAt
  };
}
function socialMetricInputsHTML(prefix,metrics={}){
  const m=normalizeSocialMetrics(metrics);
  const updated=m.recordedAt && !Number.isNaN(Date.parse(m.recordedAt))
    ? `<span class="social-metric-recorded">마지막 기록: ${esc(new Date(m.recordedAt).toLocaleString('ko-KR'))}</span>` : '';
  return `<section class="social-metric-editor" aria-label="콘텐츠 공개 성과 기록">
    <div class="social-metric-editor-heading">콘텐츠 반응 지표 <small>수동 기록</small></div>
    <div class="social-metric-input-grid">
      <div class="form-row"><label class="form-label" for="${prefix}-views">조회수</label><input type="text" inputmode="numeric" autocomplete="off" class="detail-input" id="${prefix}-views" value="${socialCountText(m.views)}" placeholder="예: 12,345" aria-label="조회수"></div>
      <div class="form-row"><label class="form-label" for="${prefix}-likes">좋아요 수</label><input type="text" inputmode="numeric" autocomplete="off" class="detail-input" id="${prefix}-likes" value="${socialCountText(m.likes)}" placeholder="예: 567" aria-label="좋아요 수"></div>
      <div class="form-row"><label class="form-label" for="${prefix}-comments">댓글 수</label><input type="text" inputmode="numeric" autocomplete="off" class="detail-input" id="${prefix}-comments" value="${socialCountText(m.comments)}" placeholder="예: 42" aria-label="댓글 수"></div>
    </div>
    <p class="social-metric-help">직접 확인한 숫자만 입력합니다. 빈칸은 미입력이며 0과 구분됩니다. API 호출 없이 저장됩니다.</p>${updated}
  </section>`;
}
function socialMetricCardHTML(it){
  const m=normalizeSocialMetrics(it.socialMetrics);
  if(m.views===null && m.likes===null && m.comments===null)return '';
  return `<div class="card-social-metrics" aria-label="직접 기록한 성과"><span>${m.views===null?'조회 —':'조회 '+socialCountText(m.views)}</span><span>${m.likes===null?'좋아요 —':'좋아요 '+socialCountText(m.likes)}</span><span>${m.comments===null?'댓글 —':'댓글 '+socialCountText(m.comments)}</span></div>`;
}


// ─── 상세페이지 아카이브: 기존 미디어 items를 보존하면서 화면과 분석 분류만 분리 ───
const PDP_AI_RESULTS_FILE_NAME='refboard-pdp-ai.json';
const PDP_PRODUCT_CATEGORIES=['주방세제','세탁세제','세정·청소용품','생활·위생용품','뷰티·퍼스널케어','식품·음료','리빙·인테리어','패션·잡화','테크·가전','문화·굿즈','기타'];
const PDP_APPEALS=['세정력·성능','안전성·시험 근거','성분·원료','향·감각 경험','사용 편의성','디자인·패키지','경제성·용량','문제 해결','브랜드 스토리·철학','친환경·지속가능성','후기·사회적 증거','차별화·비교','혜택·가격','인증·수상','기타'];
const PDP_SECTIONS=['첫 화면·후킹','고객 문제·공감','핵심 혜택·USP','기능·성능 설명','시험·인증·근거','사용 장면·시연','사용법·FAQ','경쟁 제품 비교','브랜드 스토리','리뷰·사회적 증거','혜택·구매 CTA','기타'];
function normalizeDetailPage(raw={}){
  const obj=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
  const validArray=v=>Array.isArray(v)?[...new Set(v.filter(x=>typeof x==='string'&&x.trim()).map(x=>x.trim()))]:[];
  return {...obj,
    productCategory:typeof obj.productCategory==='string'?obj.productCategory:'',
    appeals:validArray(obj.appeals),
    sections:validArray(obj.sections),
    heroCopy:typeof obj.heroCopy==='string'?obj.heroCopy:'',
    structureNote:typeof obj.structureNote==='string'?obj.structureNote:'',
    appealEntries:Array.isArray(obj.appealEntries)?obj.appealEntries.filter(e=>e&&typeof e==='object').map(e=>({
      ...e,id:typeof e.id==='string'&&e.id?e.id:uid('pe'),
      type:typeof e.type==='string'?e.type:'',
      copy:typeof e.copy==='string'?e.copy:'',
      evidence:typeof e.evidence==='string'?e.evidence:''
    })):[]
  };
}
function isDetailPageItem(it){
  if(!it)return false;
  if(it.collectionKind==='detailPage')return true;
  if(it.collectionKind==='references')return false; // 수동 분류는 레거시 태그보다 우선
  if((it.facets?.purpose||[]).includes('상세페이지'))return true;
  if((it.catIds||[]).some(id=>{
    const c=categories.find(cat=>cat.id===id);
    return c&&/^(?:상세\s*페이지|pdp|상품\s*상세)$/.test(String(c.name||'').trim().toLowerCase());
  }))return true;
  // 제목/파일명에서 '상세페이지'가 명시된 경우에만 자동으로 분리합니다.
  return /상세\s*페이지|(?:^|[^a-z])pdp(?:[^a-z]|$)|detail[ _-]*page/i.test([it.title,it.fileName].filter(Boolean).join(' '));
}
function isDetailPageCandidate(it){
  if(!it||isDetailPageItem(it)||it.collectionKind==='references')return false;
  return (it.catIds||[]).some(id=>{
    const cat=categories.find(c=>c.id===id);
    return id==='c-ux-page'||cat?.name==='랜딩/상세페이지'||cat?.name==='PDP/상세페이지';
  });
}
function referenceItems(){return items.filter(it=>!isDetailPageItem(it));}
function detailPageItems(){return items.filter(isDetailPageItem);}
// AI 자동분류는 이미지와 이미지 전용 캐러셀만. 영상·링크·영상 포함 캐러셀은 수동 분류합니다.
function isPdpAutoImageItem(it){
  if(!it)return false;
  if(it.type==='image')return !/^video\//i.test(String(it.mimeType||'')) &&
    !/\.(?:mp4|mov|m4v|webm|avi|mpeg|mpg|wmv|3gp)(?:[?#]|$)/i.test(String(it.fileName||it.src||''));
  if(it.type!=='carousel')return false;
  return Array.isArray(it.carousel)&&it.carousel.length>0&&it.carousel.every(slide=>slide&&
    !/^video\//i.test(String(slide.mimeType||'')) &&
    !/\.(?:mp4|mov|m4v|webm|avi|mpeg|mpg|wmv|3gp)(?:[?#]|$)/i.test(String(slide.fileName||slide.src||'')));
}


// 상세페이지 AI 상태와 제품/소구 수동 분류 완료는 별개입니다.
function pdpAiStatus(it){
  if(!isPdpAutoImageItem(it))return 'manual';
  const value=it.detailPage?.pdpAi?.status;
  return ['pending','processing','done','retry','review','error','skipped'].includes(value)?value:'pending';
}
const PDP_AI_LABELS={pending:'분석 대기',processing:'분석 중',done:'AI 완료',retry:'재시도 예정',review:'확인 필요',error:'분석 실패',skipped:'분석 제외',manual:'수동 분류'};
let pdpAiLastSync='';
function pdpClassificationSnapshot(it){
  const p=normalizeDetailPage(it?.detailPage);
  return JSON.stringify({productCategory:p.productCategory,appeals:[...p.appeals].sort(),sections:[...p.sections].sort(),heroCopy:p.heroCopy,structureNote:p.structureNote,
    appealEntries:p.appealEntries.map(e=>({type:e.type,copy:e.copy,evidence:e.evidence})).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))});
}
function pdpAiSuggestionApply(item,suggested,analyzedAt){
  if(!suggested||typeof suggested!=='object')return false;
  const before=pdpClassificationSnapshot(item);
  const p=normalizeDetailPage(item.detailPage);
  const manualTime=Date.parse(p.manualEditedAt||'')||0;
  const analysisTime=Date.parse(analyzedAt||'')||0;
  // 사용자 편집이 AI 결과보다 나중이라면, 사용자가 선택 취소한 태그를 다시 추가하지 않습니다.
  // 비어 있는 필드만 안전하게 채울 수 있는지 검사합니다.
  const protectedEdits=!!manualTime&&manualTime>=analysisTime;
  if(!p.productCategory&&!protectedEdits)p.productCategory=String(suggested.productCategory||'');
  if(!protectedEdits){
    p.appeals=[...new Set([...p.appeals,...(Array.isArray(suggested.appeals)?suggested.appeals.filter(x=>PDP_APPEALS.includes(x)):[])])];
    p.sections=[...new Set([...p.sections,...(Array.isArray(suggested.sections)?suggested.sections.filter(x=>PDP_SECTIONS.includes(x)):[])])];
    if(!p.heroCopy)p.heroCopy=String(suggested.heroCopy||'');
    if(!p.structureNote)p.structureNote=String(suggested.structureNote||'');
    for(const e of Array.isArray(suggested.appealEntries)?suggested.appealEntries:[]){
      if(!e||(!e.copy&&!e.evidence)||!PDP_APPEALS.includes(e.type))continue;
      if(!p.appealEntries.some(x=>x.type===e.type&&x.copy===e.copy))p.appealEntries.push({id:uid('pe'),type:e.type,copy:String(e.copy||''),evidence:String(e.evidence||'')});
    }
  }
  item.detailPage=p;
  return before!==pdpClassificationSnapshot(item);
}
// Drive의 AI 상태와 실제 소구 필드 갱신은 서로 다릅니다.
// 기존 AI 상태가 같더라도 누락된 소구 데이터는 재반영할 수 있도록 합니다.
function mergePdpAiFromDrive(remoteItems){
  const incoming=new Map((remoteItems||[]).filter(it=>it&&it.id).map(it=>[it.id,it]));
  let updated=0;
  for(const it of items){
    const remote=incoming.get(it.id),ai=remote?.detailPage?.pdpAi;
    if(!remote||!ai||!isDetailPageItem(it)||!isPdpAutoImageItem(it))continue;
    const current=it.detailPage?.pdpAi||{};
    const localRequest=Date.parse(current.requestedAt||'')||0;
    const remoteTime=Date.parse(ai.analyzedAt||ai.requestedAt||'')||0;
    if(current.status==='pending'&&localRequest>remoteTime)continue;
    const currentTime=Date.parse(current.analyzedAt||current.requestedAt||'')||0;
    if(remoteTime<currentTime)continue;
    if(!it.detailPage)it.detailPage=normalizeDetailPage({});
    const changedContent=ai.status==='done'?pdpAiSuggestionApply(it,ai.suggested,ai.analyzedAt):false;
    const changedStatus=JSON.stringify(it.detailPage.pdpAi||{})!==JSON.stringify(ai);
    if(changedStatus)it.detailPage.pdpAi={...ai};
    if(changedContent||changedStatus)updated++;
  }
  return updated;
}
// 상세페이지 AI 결과 전용 파일을 우선 읽습니다. 기존 Code.gs의 JSON은 호환용으로만 조회합니다.
// 파일이 서로 다른 Drive JSON에 연결됐다면 조용히 0건 처리하지 않고 오류로 알려줍니다.
async function getPdpDriveAnalysisSnapshot(){
  ensureDriveToken();await ensureDriveFolder();
  const source=await findDriveFile(DRIVE_DATA_FILE_NAME,'application/json',gdriveFolderId);
  if(!source)throw new Error('Drive에 refboard-data.json이 없습니다. 사이트에서 Drive에 저장하고 다시 시도하세요.');
  gdriveDataFileId=source.id;
  const data=await (await driveFetch(`https://www.googleapis.com/drive/v3/files/${source.id}?alt=media`)).json();
  if(!Array.isArray(data.items))throw new Error('기존 Drive 데이터에 items 배열이 없습니다.');
  const previous=new Map(data.items.filter(it=>it?.id&&it.detailPage?.pdpAi).map(it=>[it.id,{id:it.id,detailPage:{pdpAi:it.detailPage.pdpAi}}]));
  const sidecar=await findDriveFile(PDP_AI_RESULTS_FILE_NAME,'application/json',gdriveFolderId);
  let sidecarCount=0,sidecarUpdatedAt='',sidecarFileId='';
  if(sidecar){
    sidecarFileId=sidecar.id;
    const result=await (await driveFetch(`https://www.googleapis.com/drive/v3/files/${sidecar.id}?alt=media`)).json();
    if(!result||typeof result.results!=='object'||Array.isArray(result.results)||!result.results)
      throw new Error('상세페이지 AI 결과 파일의 형식이 잘못되었습니다.');
    if(result.sourceDataFileId&&result.sourceDataFileId!==source.id)
      throw new Error('상세페이지 AI 결과가 다른 레퍼런스 JSON에 연결되어 있습니다. Apps Script의 pdpCheckSetup에서 Drive 파일 ID를 확인해 주세요.');
    sidecarUpdatedAt=result.updatedAt||'';
    for(const [id,ai] of Object.entries(result.results)){
      if(!id||!ai||typeof ai!=='object')continue;
      sidecarCount++;
      const old=previous.get(id)?.detailPage?.pdpAi;
      // 일반 JSON에 더 최근에 직접 요청한 재분류가 있으면 해당 요청을 보존합니다.
      const oldRequested=Date.parse(old?.requestedAt||'')||0;
      const newTime=Date.parse(ai.analyzedAt||ai.requestedAt||'')||0;
      if(old?.status==='pending'&&oldRequested>newTime)continue;
      previous.set(id,{id,detailPage:{pdpAi:ai}});
    }
  }
  return {items:[...previous.values()],sourceDataFileId:source.id,sidecarFileId,
    sidecarCount,sidecarUpdatedAt,legacyCount:data.items.filter(it=>it?.detailPage?.pdpAi).length};
}
function pdpHasUnsavedEditorChanges(){
  if(collectionPage!=='detailPages'||!selectedId||!$('detail-panel')?.classList.contains('open')||!$('pdp-product-category'))return false;
  const it=items.find(x=>x.id===selectedId);if(!it)return false;
  const p=normalizeDetailPage(it.detailPage),draft=readDetailPageEditorFields(p);
  const sorted=v=>JSON.stringify([...v].sort());
  return ($('detail-edit-title')?.value.trim()||'제목없음')!==it.title ||
    ($('detail-edit-brand')?.value||'')!==(it.brand||'') ||
    ($('detail-edit-notes')?.value||'')!==(it.notes||'') ||
    ($('detail-edit-link')?.value||'')!==(it.sourceUrl|| (it.type==='link'?it.src:'')||'') ||
    draft.productCategory!==p.productCategory||draft.heroCopy!==p.heroCopy||draft.structureNote!==p.structureNote||
    sorted(draft.appeals)!==sorted(p.appeals)||sorted(draft.sections)!==sorted(p.sections)||
    JSON.stringify(draft.appealEntries)!==JSON.stringify(p.appealEntries);
}
function pdpSyncFeedback(message,tone='info'){
  const el=$('pdp-sync-feedback');
  if(!el)return;
  el.textContent=String(message||'');
  el.hidden=!message;
  el.dataset.tone=tone;
}
function pdpSyncRemoteSummary(snapshot){
  const remote=snapshot.items||[];
  const matched=remote.filter(x=>items.some(it=>it.id===x.id&&isDetailPageItem(it)&&isPdpAutoImageItem(it)));
  const done=matched.filter(x=>x.detailPage?.pdpAi?.status==='done');
  const waiting=matched.filter(x=>['pending','processing','retry'].includes(x.detailPage?.pdpAi?.status));
  const failed=matched.filter(x=>['error','skipped','review'].includes(x.detailPage?.pdpAi?.status));
  return {remote:remote.length,matched:matched.length,done:done.length,waiting:waiting.length,failed:failed.length};
}
async function syncPdpAiClassificationResults(){
  if(pdpHasUnsavedEditorChanges()){
    const message='입력 중인 상세페이지를 먼저 ‘수정 저장’해 주세요. 입력 내용이 덮어써지지 않도록 가져오기를 중단했습니다.';
    pdpSyncFeedback(message,'error');showToast(message,'error');return false;
  }
  if(aiSyncBusy||driveSaveBusy||driveSignInBusy||copyDriveLoading){
    pdpSyncFeedback('다른 Drive 저장·불러오기 작업이 진행 중입니다. 완료 후 다시 눌러주세요.','error');return false;
  }
  const button=$('pdp-sync-ai-btn');
  aiSyncBusy=true;
  if(button){button.disabled=true;button.textContent='결과 확인 중…';}
  pdpSyncFeedback('Google Drive에서 상세페이지 AI 결과를 확인하고 있습니다…');
  try{
    const snapshot=await getPdpDriveAnalysisSnapshot();
    const summary=pdpSyncRemoteSummary(snapshot);
    if(!snapshot.sidecarFileId&&!snapshot.legacyCount){
      const message='상세페이지 AI 결과 파일이 없습니다. Apps Script에서 pdpClassifyNextBatch를 실제 실행하고 완료된 뒤 다시 눌러주세요. (pdpCheckSetup은 연결 진단만 합니다.)';
      pdpSyncFeedback(message,'error');showToast('분석 결과 파일을 찾지 못했습니다.','error');return false;
    }
    if(snapshot.sidecarFileId&&snapshot.sidecarCount===0&&!snapshot.legacyCount){
      const message='상세페이지 AI 결과 파일은 있지만 분석 기록이 비어 있습니다. Apps Script의 pdpClassifyNextBatch 실행 로그를 확인해 주세요.';
      pdpSyncFeedback(message,'error');return false;
    }
    if(!summary.matched){
      const message=`Drive에 AI 기록 ${summary.remote}건이 있지만 현재 상세페이지와 일치하는 ID가 없습니다. 사이트 상단 ‘Drive에 저장’ 후 양쪽에서 같은 refboard-data.json을 사용하는지 확인해 주세요.`;
      pdpSyncFeedback(message,'error');console.warn('상세페이지 AI 기록 ID 불일치:',{sourceDataFileId:snapshot.sourceDataFileId,sidecarFileId:snapshot.sidecarFileId,remote:summary.remote,localDetail:detailPageItems().length});return false;
    }
    const before=new Map(items.filter(it=>isDetailPageItem(it)).map(it=>[it.id,pdpClassificationSnapshot(it)]));
    const changed=mergePdpAiFromDrive(snapshot.items);
    const applied=items.filter(it=>before.has(it.id)&&before.get(it.id)!==pdpClassificationSnapshot(it)).length;
    if(changed){
      saveLocal();
      // AI 결과는 전용 Drive JSON에 이미 있으나, 소구 필드의 로컬 병합분은
      // 기존 정책대로 사용자가 'Drive에 저장'을 눌러 일반 JSON에 반영합니다.
      if(applied)setManualDrivePending(true);
    }
    pdpAiLastSync=new Date().toISOString();
    renderDetailPages();
    if(selectedId&&collectionPage==='detailPages'&&$('detail-panel')?.classList.contains('open'))renderDetail();
    console.info('상세페이지 AI 결과 반영:',{sourceDataFileId:snapshot.sourceDataFileId,sidecarFileId:snapshot.sidecarFileId,sourceAIRecords:summary.remote,matchedAIRecords:summary.matched,completedAIRecords:summary.done,updatedRecords:changed,appliedClassification:applied,otherResults:summary.failed,unfinished:summary.waiting});
    let message='',tone='success';
    if(applied){
      message=`상세페이지 ${applied}건에 제품 카테고리·소구 분석을 반영했습니다. (AI 기록 갱신 ${changed}건) · 다른 기기에도 유지하려면 상단 ‘Drive에 저장’을 눌러 주세요.`;
    }else if(!summary.done){
      message='Drive 연결은 정상이며 AI 기록을 찾았지만, 아직 소구 분류가 완료된 이미지가 없습니다. Apps Script에서 pdpClassifyNextBatch를 실행해 완료 결과가 생성되는지 확인해 주세요. 연결 진단(pdpCheckSetup)만 실행해서는 분석되지 않습니다.';
      tone='warning';
    }else if(changed){
      message=`AI 기록 ${changed}건을 불러왔지만 상세페이지 소구 필드는 변경되지 않았습니다. 기존 수동 편집이 더 최신이거나 AI 결과에 확인 가능한 소구가 없을 수 있습니다.`;
      tone='warning';
    }else{
      message=`완료된 AI 기록 ${summary.done}건을 확인했습니다. 이미 반영된 내용이거나 사용자 수동 편집이 더 최신이라 변경할 항목이 없습니다.`;
    }
    pdpSyncFeedback(message,tone);
    showToast(applied?`${applied}건 소구 반영 완료`:summary.done?'AI 결과 확인 완료':'완료된 AI 분석 없음',applied?'success':'');
    return true;
  }catch(e){
    console.error('상세페이지 AI 결과 반영 실패:',e);
    let message=String(e?.message||e||'알 수 없는 오류');
    if(e.name!=='DriveAuthError'&&/403|권한/i.test(message))message+=' · Google Drive의 파일 접근 권한을 확인해 주세요.';
    pdpSyncFeedback('결과 반영 실패: '+message,'error');
    showToast('상세페이지 AI 결과 반영에 실패했습니다.','error');
    return false;
  }finally{
    aiSyncBusy=false;
    if(button){button.disabled=false;button.textContent='결과 반영';}
  }
}
function requestPdpReclassification(id){
  const it=items.find(x=>x.id===id);if(!it||!isDetailPageItem(it)||!isPdpAutoImageItem(it))return;
  if(!confirm('이 이미지의 AI 분류를 다시 요청할까요? 기존 수동 태그와 메모는 유지됩니다. Drive에 저장한 후 Apps Script가 실행되어야 처리됩니다.'))return;
  const p=normalizeDetailPage(it.detailPage),old=p.pdpAi||{};
  p.pdpAi={...old,status:'pending',retryCount:0,reason:'사용자 재분류 요청',nextRetryAt:'',requestedAt:new Date().toISOString()};
  it.detailPage=p;
  try{saveLocal();setManualDrivePending(true);}catch(e){p.pdpAi=old;showToast('재분류 요청 저장 실패','error');return;}
  renderDetailPages();renderDetail();
  showToast('재분류 대기 등록 · Drive에 저장한 다음 Apps Script를 실행해 주세요.','success');
}
function pdpAiDetailHTML(it){
  const status=pdpAiStatus(it), ai=it.detailPage?.pdpAi||{};
  const date=ai.analyzedAt&&!Number.isNaN(Date.parse(ai.analyzedAt))?new Date(ai.analyzedAt).toLocaleString('ko-KR'):'';
  const due=ai.nextRetryAt&&!Number.isNaN(Date.parse(ai.nextRetryAt))?new Date(ai.nextRetryAt).toLocaleString('ko-KR'):'';
  const confidence=Number.isFinite(Number(ai.confidence))&&ai.confidence!==undefined?` · AI 자체 신뢰도 ${Math.round(Number(ai.confidence)*100)}%`:'';
  return `<section class="pdp-ai-detail" aria-label="이 상세페이지의 AI 분류 상태"><div class="pdp-ai-detail-head"><strong>AI 분류 기록</strong><span class="pdp-ai-status-pill pdp-ai-${esc(status)}">${esc(PDP_AI_LABELS[status])}</span></div>
    <p>${status==='manual'?'영상·영상 포함 캐러셀·링크는 AI 분석 대상에서 제외되며 직접 분류합니다.':status==='pending'?'Drive에 저장된 뒤 Apps Script에서 분석할 수 있습니다.':status==='retry'?`Gemini가 일시적으로 응답하지 않아 재시도 예정${due?' · '+esc(due):''}`:status==='done'?'AI가 확인한 제품군·소구·구성 단계가 아래 편집란에 반영됩니다. 직접 수정할 수 있습니다.':''}</p>
    ${ai.reason?`<p class="pdp-ai-error-reason">${esc(ai.reason)}</p>`:''}${date?`<small>마지막 분석 ${esc(date)}${esc(confidence)}</small>`:''}
    ${status!=='manual'?`<button type="button" class="detail-btn" onclick="requestPdpReclassification(selectedId)">AI 재분류 요청</button><p class="pdp-ai-detail-tip">수동 메모·카피는 지워지지 않습니다. Drive에 저장해야 요청이 반영됩니다.</p>`:''}
  </section>`;
}

function normalizeItem(raw={}){
  let src=raw.src || raw.url || raw.mediaUrl || '';
  const sourceUrl=raw.sourceUrl || raw.source_url || '';
  let driveFileId=raw.driveFileId || raw.fileId || extractGoogleDriveFileId(src) || extractGoogleDriveFileId(sourceUrl) || '';
  let type=raw.type || (String(raw.mimeType||raw.fileType||'').startsWith('video/')?'video':'image');

  // sourceUrl에만 남은 이미지 주소와 Google Drive 공유 링크를 자동 복구합니다.
  if(!src && isDirectMediaUrl(sourceUrl)) src=sourceUrl;
  if(type!=='carousel' && type!=='video' && type!=='image' && type!=='link') type=guessType(src||sourceUrl);

  return {
    id: raw.id || uid(),
    collectionKind:raw.collectionKind==='detailPage'?'detailPage':(raw.collectionKind==='references'?'references':''),
    detailPage:raw.detailPage&&typeof raw.detailPage==='object'?normalizeDetailPage(raw.detailPage):null,
    title: first(raw.title, raw.name, raw.filename, '제목없음'),
    type,
    src,
    previewSrc: raw.previewSrc || '',
    driveFileId,
    mimeType: raw.mimeType || raw.fileType || '',
    thumbnailLink: raw.thumbnailLink || raw.thumbnail || '',
    fileName: raw.fileName || raw.filename || raw.name || fileNameFromUrl(src) || '',
    localBlobKey: raw.localBlobKey || '',
    catIds: Array.isArray(raw.catIds)?raw.catIds:[],
    facets: {...migrateDecisionFacets(raw.facets), hex: raw.facets?.hex || ''},
    memoMigrated: true,
    platform: raw.platform || '', brand: raw.brand || '', sourceType: raw.sourceType || raw.source_type || '', sourceUrl,
    caption: '', hook: '', cta: '',
    imageCopy: '',
    visualNotes: '', contentNotes: '', notes: raw.memoMigrated ? (raw.notes || '') : legacyMemo(raw),
    carousel: Array.isArray(raw.carousel)?raw.carousel.map(slide=>normalizeMediaRef(slide)):[],
    ts: raw.ts || raw.createdAt || Date.now(),
    _file: raw._file,
    videoAnalysis: raw.videoAnalysis && typeof raw.videoAnalysis==='object' ? normalizeVideoAnalysis(raw.videoAnalysis) : null,
    socialMetrics: getItemSocialMetrics(raw)
  };
}

// 영상 분석 상태만 JSON으로 저장합니다. 프레임 Blob은 IndexedDB에 별도 보관됩니다.
function normalizeVideoAnalysis(raw){
  const result=raw.result&&typeof raw.result==='object'?raw.result:null;
  return {mode:raw.mode==='full'?'full':'frames',status:['queued','done','error'].includes(raw.status)?raw.status:'queued',
    requestedAt:String(raw.requestedAt||''),analyzedAt:String(raw.analyzedAt||''),model:String(raw.model||''),
    frames:Array.isArray(raw.frames)?raw.frames.slice(0,6).map(f=>({timeSec:Number(f.timeSec)||0,localBlobKey:String(f.localBlobKey||''),driveFileId:String(f.driveFileId||''),fileName:String(f.fileName||'')})):[],
    result,usage:raw.usage&&typeof raw.usage==='object'?raw.usage:null,error:String(raw.error||''),
     tagging:raw.tagging&&typeof raw.tagging==='object'?{added:Number(raw.tagging.added)||0,total:Number(raw.tagging.total)||0,appliedAt:String(raw.tagging.appliedAt||'')}:null};
}

function normalizeMediaRef(raw={}){
  let src=raw.src || raw.url || raw.mediaUrl || '';
  const sourceUrl=raw.sourceUrl || raw.source_url || '';
  if(!src && isDirectMediaUrl(sourceUrl)) src=sourceUrl;
  return {
    ...raw,
    id:raw.id||uid('s'),
    src,
    sourceUrl,
    driveFileId:raw.driveFileId||raw.fileId||extractGoogleDriveFileId(src)||extractGoogleDriveFileId(sourceUrl)||'',
    fileName:raw.fileName||raw.filename||raw.name||fileNameFromUrl(src)||'',
    mimeType:raw.mimeType||raw.fileType||'',
    thumbnailLink:raw.thumbnailLink||raw.thumbnail||'',
    localBlobKey:raw.localBlobKey||''
  };
}

function isDirectMediaUrl(url=''){
  return /^(?:https?:|data:|blob:)/i.test(String(url)) && /\.(?:png|jpe?g|gif|webp|avif|svg|mp4|webm|mov|m4v)(?:[?#].*)?$/i.test(String(url));
}

function extractGoogleDriveFileId(url=''){
  const value=String(url||'');
  const patterns=[/\/d\/([a-zA-Z0-9_-]{20,})/,/[?&]id=([a-zA-Z0-9_-]{20,})/,/\/file\/d\/([a-zA-Z0-9_-]{20,})/];
  for(const pattern of patterns){ const match=value.match(pattern); if(match) return match[1]; }
  return '';
}

function fileNameFromUrl(url=''){
  if(!url) return '';
  try{
    const parsed=new URL(String(url),location.href);
    return decodeURIComponent(parsed.pathname.split('/').filter(Boolean).pop()||'').split('?')[0].split('#')[0];
  }catch(e){
    return decodeURIComponent(String(url).split(/[?#]/)[0].split('/').pop()||'');
  }
}

function hasMediaReference(media){
  return !!(media && (media._file || media.previewSrc || media.localBlobKey || media.driveFileId || media.src || isDirectMediaUrl(media.sourceUrl)));
}

// 이전 구현은 원본 링크가 잠시 보이지 않으면 레코드 자체를 삭제했습니다.
// 미디어 로딩 문제와 데이터 삭제는 구분해야 하므로, 복구만 수행하고 자동 삭제는 하지 않습니다.
function repairAndPruneMediaItems(){
  let linked=0,missing=0;
  items=items.map(raw=>{
    const it=normalizeItem(raw);
    if(!it.src&&isDirectMediaUrl(it.sourceUrl)){it.src=it.sourceUrl;linked++;}
    if(!it.driveFileId){
      const driveId=extractGoogleDriveFileId(it.src)||extractGoogleDriveFileId(it.sourceUrl);
      if(driveId){it.driveFileId=driveId;linked++;}
    }
    if(it.type==='carousel'){
      it.carousel=(it.carousel||[]).map(normalizeMediaRef); // 누락된 슬라이드도 메타데이터를 보존
      if(!it.carousel.length||it.carousel.some(sl=>!hasMediaReference(sl)))missing++;
    }else if((it.type==='image'||it.type==='video')&&!hasMediaReference(it))missing++;
    else if(it.type==='link'&&!it.sourceUrl&&!it.src)missing++;
    if(it.type==='link'&&!it.sourceUrl&&it.src)it.sourceUrl=it.src;
    return it;
  });
  state={groups,categories,items};
  if(missing)console.warn('미디어 연결 누락 '+missing+'건 · 콘텐츠는 삭제하지 않고 보존했습니다.');
  return {linked,removed:0,missing};
}

// 브라우저에는 자동 저장하지만, Google Drive에는 사용자가 버튼을 누를 때만 저장합니다.
function isManualDrivePending(){ return localStorage.getItem(MANUAL_DRIVE_DIRTY_KEY)==='1'; }
function setManualDrivePending(pending){
  try{
    if(pending) localStorage.setItem(MANUAL_DRIVE_DIRTY_KEY,'1');
    else localStorage.removeItem(MANUAL_DRIVE_DIRTY_KEY);
  }catch(error){
    console.warn('Drive 미저장 표시 저장 실패:',error);
    showStorageFeedback('브라우저 저장 공간 부족: Drive 저장 필요 표시를 기록하지 못했습니다. 새로고침 전에 Drive에 저장하거나 JSON 백업을 받아 주세요.','error');
  }
  updateDriveUi();
}
function showStorageFeedback(message,tone='info'){
  const el=$('storage-feedback');if(!el)return;
  el.hidden=!message;
  el.dataset.tone=tone;
  const messageEl=$('storage-feedback-message');if(messageEl)messageEl.textContent=String(message||'');
  const backup=$('storage-feedback-backup');if(backup)backup.hidden=tone!=='error';
}
function describeStorageError(error){
  const message=String(error?.message||error||'알 수 없는 오류');
  if(error?.name==='QuotaExceededError'||/quota|용량|storage full|exceed/i.test(message))
    return '브라우저 저장 공간이 부족합니다. 새로고침하지 말고 Drive에 저장하거나 JSON 백업을 받아 주세요.';
  if(/IndexedDB|IDB|database|transaction/i.test(message))
    return '원본 미디어를 브라우저에 보관하지 못했습니다. 새로고침 전에 Drive에 저장하거나 원본 파일을 별도 보관해 주세요. ('+message.slice(0,120)+')';
  return '브라우저 저장 실패: '+message.slice(0,180);
}
// 현재 메모리의 메타데이터를 긴급 백업합니다. 아직 Drive로 전송하지 않은 원본 파일은 포함되지 않습니다.
function downloadEmergencyJsonBackup(){
  try{
    const blob=new Blob([JSON.stringify(makePersistableState(),null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');
    link.href=url;
    link.download='MJREF_긴급백업_'+new Date().toISOString().slice(0,10)+'.json';
    document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
    showStorageFeedback('JSON 메타데이터 백업을 준비했습니다. 아직 업로드되지 않은 이미지·영상 원본은 별도로 보관해야 합니다.','error');
  }catch(error){showStorageFeedback('백업 생성 실패: '+String(error?.message||error),'error');}
}
function updateAutosave(mode){
  const el=$('autosave-indicator');
  if(el){ el.style.color=mode==='saving'?'var(--orange)':mode==='error'?'var(--red)':'var(--green)'; el.title=mode==='saving'?'브라우저에 저장 중':mode==='error'?'브라우저 저장 실패 · 하단 안내 확인':'브라우저 로컬 저장 완료 (Google Drive는 수동 저장)'; }
}
function loadLocal(){
  try{
    const raw=JSON.parse(localStorage.getItem(LS_KEY)||'{}');
    groups=Array.isArray(raw.groups)?raw.groups:[];
    categories=Array.isArray(raw.categories)?raw.categories:[];
    items=Array.isArray(raw.items)?raw.items.map(normalizeItem):[];
    try{
      const data=JSON.parse(localStorage.getItem(VISUAL_LS_KEY)||'[]');
      const payload=Array.isArray(data)?{items:data}:data&&typeof data==='object'?data:{};
      visualItems=Array.isArray(payload.items)?payload.items.map(normalizeVisualItem):[];
      visualFolders=normalizeVisualFolders(payload.folders);
      visualFolderAssignments=normalizeVisualAssignments(payload.assignments,visualFolders);
    }catch(err){
      console.warn('비주얼 보관함 로컬 복원 오류:',err);
      visualItems=[];visualFolders=[];visualFolderAssignments={};
    }
    copyNotes=normalizeCopyNotes(raw.copyNotes);
    state={groups,categories,items};
  }catch(e){ console.warn(e); }
}

function makePersistableState(){
  const cleanItem=(it)=>{
    const o={...it};
    delete o._file; delete o.previewSrc; delete o._uploading;
    if(typeof o.src==='string' && o.src.startsWith('blob:')) o.src='';
    if(Array.isArray(o.carousel)) o.carousel=o.carousel.map(sl=>{ const s={...sl}; delete s._file; delete s.previewSrc; delete s._uploading; if(typeof s.src==='string' && s.src.startsWith('blob:')) s.src=''; return s; });
    return o;
  };
  normalizeCategoryGroups();
  return {groups,categories,items:items.map(cleanItem),copyNotes:copyNotes.map(note=>({...note}))};
}

function saveLocal(){
  // 실제 저장 실패를 성공으로 표시하지 않습니다. 예전 데이터는 setItem 실패 시 그대로 남습니다.
  const serialized=JSON.stringify(makePersistableState());
  localStorage.setItem(LS_KEY,serialized);
  if(localStorage.getItem(LS_KEY)!==serialized)throw new Error('브라우저에 저장된 값을 다시 확인하지 못했습니다.');
  const visualSerialized=JSON.stringify(visualPersistableState());
  localStorage.setItem(VISUAL_LS_KEY,visualSerialized);
  if(localStorage.getItem(VISUAL_LS_KEY)!==visualSerialized)throw new Error('비주얼 보관함의 로컬 저장에 실패했습니다.');
  updateAutosave('saved');
  return true;
}

async function saveData(){
  updateAutosave('saving');
  try{
    // 원본 파일이 IndexedDB에 저장되지 않았다면 메타데이터만 성공했다고 표시하지 않습니다.
    const cached=await cachePendingLocalFiles();
    const failure=cached.find(x=>x.status==='rejected');
    if(failure)throw new Error('IndexedDB 원본 미디어 저장 실패: '+String(failure.reason?.message||failure.reason));
    saveLocal();
    setManualDrivePending(true); // 브라우저 저장과 Drive 저장은 분리됩니다.
    showStorageFeedback('브라우저 저장 완료 · 다른 기기에서도 보려면 상단 ‘Drive에 저장’을 눌러 주세요.','success');
    return true;
  }catch(error){
    updateAutosave('error');
    const message=describeStorageError(error);
    console.error('MJREF 브라우저 저장 실패:',error);
    showStorageFeedback(message,'error');
    showToast('브라우저 저장 실패 · 아래 안내를 확인하세요.','error');
    return false;
  }
}

// ─── Google Drive Auth ───
function nowMs(){ return Date.now(); }
function getGapiConfig(){ return {clientId:localStorage.getItem(GDRIVE_CLIENT_ID_KEY)||''}; }

function cacheDriveToken(token,expiresIn){
  if(!token) return;
  const exp=nowMs()+Math.max(0,Number(expiresIn||3600)-90)*1000;
  gdriveToken=token;
  gdriveTokenExpiresAt=exp;
  try{
    sessionStorage.setItem(GDRIVE_TOKEN_STORE_KEY,token);
    sessionStorage.setItem(GDRIVE_TOKEN_EXP_KEY,String(exp));
  }catch(e){ console.warn(e); }
  updateDriveUi();
}

function restoreCachedDriveToken(){
  try{
    const token=sessionStorage.getItem(GDRIVE_TOKEN_STORE_KEY)||'';
    const exp=Number(sessionStorage.getItem(GDRIVE_TOKEN_EXP_KEY)||0);
    if(token && exp>nowMs()){
      gdriveToken=token;
      gdriveTokenExpiresAt=exp;
      return token;
    }
  }catch(e){ console.warn(e); }
  return '';
}

function invalidateDriveToken(token=gdriveToken){
  // A late 401 from an older request must not clear a newly renewed token.
  if(token!==gdriveToken)return;
  gdriveToken=null;
  gdriveTokenExpiresAt=0;
  try{
    sessionStorage.removeItem(GDRIVE_TOKEN_STORE_KEY);
    sessionStorage.removeItem(GDRIVE_TOKEN_EXP_KEY);
  }catch(error){console.warn('Drive token cache cleanup failed:',error);}
  updateDriveUi();
}

function currentDriveToken(){
  if(gdriveToken && gdriveTokenExpiresAt>nowMs())return gdriveToken;
  if(gdriveToken)invalidateDriveToken();
  return restoreCachedDriveToken();
}

function driveAuthError(code,message){
  return Object.assign(new Error(message),{name:'DriveAuthError',code});
}

function driveReconnectError(){
  return driveAuthError('reauth_required','상단 ‘Google 연결’에서 기존 Drive 계정으로 다시 연결한 뒤 작업을 다시 눌러 주세요.');
}

function openGdriveSetup(){
  let modal=$('gdrive-setup-modal');
  if(!modal){
    modal=document.createElement('div'); modal.id='gdrive-setup-modal'; modal.className='modal-overlay';
    modal.innerHTML=`<div class="modal-box"><h3>Google Drive 설정</h3>
      <p style="font-size:12px;line-height:1.8;color:var(--t2);margin-bottom:14px;">Google Cloud OAuth 2.0 웹 클라이언트 ID를 입력하세요. 저장 후 Google 연결을 누르면 이미지·영상 파일까지 Drive에 저장/불러오기 됩니다.</p>
      <div class="form-row"><label class="form-label">OAuth Client ID</label><input class="form-input" id="gdrive-client-id-input" placeholder="000000.apps.googleusercontent.com"></div>
      <div class="modal-actions"><button class="btn-cancel" onclick="closeModal('gdrive-setup-modal')">취소</button><button class="btn-primary" onclick="saveGdriveSetup()">저장</button></div></div>`;
    document.body.appendChild(modal);
  }
  $('gdrive-client-id-input').value=getGapiConfig().clientId;
  modal.classList.add('open');
}

function saveGdriveSetup(){ 
  const v=$('gdrive-client-id-input').value.trim(); 
  if(!v){showToast('Client ID를 입력해주세요','error');return;} 
  if(v!==getGapiConfig().clientId){
    localStorage.setItem(GDRIVE_CLIENT_ID_KEY,v);
    invalidateDriveToken();
    gdriveFolderId=gdriveAssetFolderId=gdriveDataFileId=null;
  }
  closeModal('gdrive-setup-modal'); 
  updateDriveUi(); 
  showToast('Drive 설정 저장 완료','success'); 
}

function updateDriveUi(){
  const connected=!!gdriveToken&&gdriveTokenExpiresAt>nowMs();
  const status=$('gdrive-status');
  if(status){
    const pending=isManualDrivePending();
    status.textContent=connected?(pending?'Drive 저장 필요':'Drive 연결됨 · 수동 저장'):(pending?'로컬 변경됨 · Drive 미연결':'Drive 미연결');
    status.title=pending?'변경사항은 브라우저에만 저장되어 있습니다. Drive 저장을 눌러 반영하세요.':'Google Drive 자동 저장이 꺼져 있습니다.';
    status.style.color=pending?'var(--orange)':'var(--t3)';
  }
  const saveBtn=$('gdrive-save-btn');
  if(saveBtn) saveBtn.title=isManualDrivePending()?'Drive에 저장되지 않은 로컬 변경사항이 있습니다. 클릭하면 저장합니다.':'Google Drive에 수동 저장';
  const banner=$('gdrive-setup-banner'); if(banner) banner.style.display=getGapiConfig().clientId?'none':'inline-block';
  const btn=$('gdrive-connect-btn'); if(btn) btn.textContent=connected?'Google 연결됨':'Google 연결';
}

// Call only from an explicit button click, before any async work.
function requestDriveToken(){
  const {clientId}=getGapiConfig();
  if(!clientId){
    openGdriveSetup();
    throw driveAuthError('client_id_missing','Google Drive 설정에 OAuth Client ID를 입력한 뒤 다시 시도해 주세요.');
  }
  const oauth=window.google?.accounts?.oauth2;
  if(!oauth)throw driveAuthError('sdk_unavailable','Google 연결 기능을 불러오지 못했습니다. Google 로그인 스크립트 차단 여부를 확인해 주세요.');
  return new Promise((resolve,reject)=>{
    let finished=false;
    const finish=(error,response)=>{
      if(finished)return;
      finished=true;
      clearTimeout(timer);
      if(error){reject(error);return;}
      cacheDriveToken(response.access_token,response.expires_in);
      gdriveFolderId=gdriveAssetFolderId=gdriveDataFileId=null;
      resolve(response.access_token);
    };
    const timer=setTimeout(()=>finish(driveAuthError('auth_timeout','Google 인증 응답을 받지 못했습니다. 열려 있는 인증창을 닫고 ‘Google 연결’에서 다시 시도해 주세요.')),120000);
    try{
      const client=oauth.initTokenClient({
        client_id:clientId,
        scope:DRIVE_SCOPE,
        callback:(response)=>{
          if(response?.error==='access_denied'){
            finish(driveAuthError('access_denied','Google이 Drive 접근을 거부했습니다. ‘Google 연결’에서 MJREF에 사용하던 계정을 선택하고 Drive 권한을 확인해 주세요.'));
          }else if(response?.error||!response?.access_token){
            finish(driveAuthError('oauth_failed','Google 인증 오류가 발생했습니다. 인증창의 계정 및 OAuth 설정을 확인해 주세요.'));
          }else if(!oauth.hasGrantedAllScopes(response,DRIVE_SCOPE)){
            finish(driveAuthError('scope_missing','Google Drive 권한이 선택되지 않았습니다. ‘Google 연결’에서 Drive 권한을 승인해 주세요.'));
          }else{
            finish(null,response);
          }
        },
        error_callback:(error)=>{
          const messages={
            popup_closed:'인증이 완료되기 전에 Google 창이 닫혔습니다. ‘Google 연결’에서 계정 선택과 권한 승인을 완료해 주세요.',
            popup_failed_to_open:'Google 인증창을 열지 못했습니다. 이 사이트의 팝업을 허용하고 ‘Google 연결’을 다시 눌러 주세요.'
          };
          finish(driveAuthError(error?.type||'popup_error',messages[error?.type]||'Google 인증창에서 오류가 발생했습니다. ‘Google 연결’을 다시 눌러 주세요.'));
        }
      });
      client.requestAccessToken({prompt:'select_account'});
    }catch(error){
      finish(driveAuthError('oauth_setup_failed','Google 인증을 시작하지 못했습니다. OAuth Client ID와 사이트 주소 설정을 확인해 주세요.'));
    }
  });
}

// Background requests may use a valid token, but must never open an OAuth popup.
function ensureDriveToken(){
  const token=currentDriveToken();
  if(!token)throw driveReconnectError();
  return token;
}

async function gdriveSignIn(){
  if(driveSignInBusy||driveSaveBusy||copyDriveLoading||aiSyncBusy){
    showToast('Drive 작업이 진행 중입니다. 완료 후 다시 눌러 주세요.','');return false;
  }
  driveSignInBusy=true;
  try{
    if(!currentDriveToken())await requestDriveToken();
    showStorageFeedback('Google Drive 연결 완료 · 이어서 ‘Drive에 저장’을 눌러 주세요.','success');
    showToast('Google Drive 연결 완료','success');
    return true;
  }catch(error){
    showStorageFeedback(`Google 연결 실패 · ${error.message}`,'error');
    showToast('Google 연결 실패 · 하단 안내를 확인해 주세요.','error');
    return false;
  }finally{driveSignInBusy=false;}
}

// ─── Drive API & Storage ───
async function fetchWithDriveToken(url,opts={}){
  const token=ensureDriveToken();
  const res=await fetch(url,{...opts,headers:{Authorization:`Bearer ${token}`,...(opts.headers||{})}});
  if(res.status===401){
    invalidateDriveToken(token);
    throw driveReconnectError();
  }
  return res;
}

async function driveFetch(url,opts={}){
  const res=await fetchWithDriveToken(url,opts);
  if(!res.ok){
    const detail=await res.text().catch(()=>'');
    throw new Error(`Drive 요청 실패 (HTTP ${res.status})${detail?': '+detail.slice(0,240):''}`);
  }
  return res;
}

async function findDriveFile(name,mimeType,parentId){
  const q=[`name='${name.replace(/'/g,"\\'")}'`,`trashed=false`]; 
  if(mimeType) q.push(`mimeType='${mimeType}'`); 
  if(parentId) q.push(`'${parentId}' in parents`);
  const url='https://www.googleapis.com/drive/v3/files?spaces=drive&supportsAllDrives=true&includeItemsFromAllDrives=true&fields=files(id,name,mimeType,parents)&q='+encodeURIComponent(q.join(' and '));
  const json=await (await driveFetch(url)).json(); 
  return json.files?.[0]||null;
}

async function listDriveFiles(parentId){
  const q=[`'${parentId}' in parents`,`trashed=false`].join(' and ');
  let files=[]; let pageToken='';
  do{
    const url='https://www.googleapis.com/drive/v3/files?spaces=drive&supportsAllDrives=true&includeItemsFromAllDrives=true&fields='+encodeURIComponent('nextPageToken,files(id,name,mimeType,size,createdTime,modifiedTime,parents,thumbnailLink,webContentLink,md5Checksum)')+'&pageSize=1000&q='+encodeURIComponent(q)+(pageToken?'&pageToken='+encodeURIComponent(pageToken):'');
    const json=await (await driveFetch(url)).json();
    files=files.concat(json.files||[]); pageToken=json.nextPageToken||'';
  }while(pageToken);
  return files;
}

async function listDriveFilesRecursive(parentId){
  const direct=await listDriveFiles(parentId);
  let all=[...direct];
  const folders=direct.filter(f=>f.mimeType==='application/vnd.google-apps.folder');
  for(const folder of folders){ all=all.concat(await listDriveFilesRecursive(folder.id)); }
  return all;
}

function isDriveMediaFile(f){ return /^image\//.test(f.mimeType||'') || /^video\//.test(f.mimeType||''); }
function cleanFileBase(name=''){
  const base=fileNameFromUrl(String(name||'')).replace(/\.[^.]+$/,'');
  return base.normalize('NFKC').replace(/[\s_\-]+/g,' ').trim().toLowerCase();
}

function fileToDriveItem(f){
  return normalizeItem({id:'d'+f.id,title:f.name,type:(f.mimeType||'').startsWith('video/')?'video':'image',driveFileId:f.id,mimeType:f.mimeType,fileName:f.name,thumbnailLink:f.thumbnailLink||'',ts:f.modifiedTime?Date.parse(f.modifiedTime):Date.now(),sourceType:'drive_assets'});
}

let _ensureDriveFolderPromise=null;
async function ensureDriveFolder(){
  if(gdriveFolderId) return gdriveFolderId;
  if(_ensureDriveFolderPromise) return _ensureDriveFolderPromise; // 동시 호출 시 폴더가 2개 생기는 것 방지
  _ensureDriveFolderPromise=(async()=>{
    let folder=await findDriveFile(DRIVE_ROOT_FOLDER_NAME,'application/vnd.google-apps.folder');
    if(!folder){
      const meta={name:DRIVE_ROOT_FOLDER_NAME,mimeType:'application/vnd.google-apps.folder'};
      folder=await (await driveFetch('https://www.googleapis.com/drive/v3/files?fields=id,name',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(meta)})).json();
    }
    gdriveFolderId=folder.id;
    const data=await findDriveFile(DRIVE_DATA_FILE_NAME,'application/json',gdriveFolderId); if(data) gdriveDataFileId=data.id;
    return gdriveFolderId;
  })();
  try{ return await _ensureDriveFolderPromise; } finally{ _ensureDriveFolderPromise=null; }
}

let _ensureAssetFolderPromise=null;
async function ensureAssetFolder(){
  if(gdriveAssetFolderId) return gdriveAssetFolderId;
  if(_ensureAssetFolderPromise) return _ensureAssetFolderPromise; // 동시 호출 시 폴더가 2개 생기는 것 방지
  _ensureAssetFolderPromise=(async()=>{
    const rootId=await ensureDriveFolder();
    let folder=await findDriveFile(DRIVE_ASSET_FOLDER_NAME,'application/vnd.google-apps.folder',rootId);
    if(!folder){
      const meta={name:DRIVE_ASSET_FOLDER_NAME,mimeType:'application/vnd.google-apps.folder',parents:[rootId]};
      folder=await (await driveFetch('https://www.googleapis.com/drive/v3/files?fields=id,name',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(meta)})).json();
    }
    gdriveAssetFolderId=folder.id;
    return gdriveAssetFolderId;
  })();
  try{ return await _ensureAssetFolderPromise; } finally{ _ensureAssetFolderPromise=null; }
}

// Google Drive 공식 resumable 프로토콜: 5MB를 넘는 이미지도 4MB 청크로 전송.
// 업로드 중 통신이 끊기면 세션에 수신 범위를 조회한 뒤 이어서 보냅니다.
const DRIVE_UPLOAD_CHUNK_BYTES = 4 * 1024 * 1024;
const DRIVE_UPLOAD_RETRY_LIMIT = 3;
const driveUploadDelay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function getResumableUploadProgress(sessionUrl, size){
  const res=await fetchWithDriveToken(sessionUrl,{
    method:'PUT',
    headers:{'Content-Range':`bytes */${size}`}
  });
  if(res.ok) return {complete:await res.json()};
  if(res.status===308){
    const match=(res.headers.get('Range')||'').match(/bytes=0-(\d+)/);
    return {offset:match?Number(match[1])+1:0};
  }
  const detail=await res.text().catch(()=>'');
  throw new Error(`업로드 세션 확인 실패 (${res.status}): ${detail.slice(0,200)}`);
}

async function uploadBlobToDrive(blob,name,mimeType,parentId=null,description='',appProperties=null){
  if(!(blob instanceof Blob)) throw new Error(`${name}: 업로드할 원본 파일을 찾을 수 없습니다.`);
  const folderId=parentId || await ensureAssetFolder();
  const type=mimeType||blob.type||'application/octet-stream';
  const metadata={name,parents:[folderId],mimeType:type};
  if(description)metadata.description=description;
  if(appProperties)metadata.appProperties=appProperties;
  const fields='id,name,mimeType,thumbnailLink,description,createdTime'+(appProperties?',appProperties':'');

  const begin=await driveFetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true&fields='+fields,{
    method:'POST',
    headers:{'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':type,'X-Upload-Content-Length':String(blob.size)},
    body:JSON.stringify(metadata)
  });
  const session=begin.headers.get('Location');
  if(!session) throw new Error('Google Drive가 업로드 세션 주소를 제공하지 않았습니다. 브라우저의 네트워크/CORS 설정을 확인하세요.');

  let offset=0;
  while(offset<blob.size){
    const end=Math.min(offset+DRIVE_UPLOAD_CHUNK_BYTES,blob.size);
    let sent=false;
    for(let attempt=0;attempt<DRIVE_UPLOAD_RETRY_LIMIT && !sent;attempt++){
      try{
        const res=await fetchWithDriveToken(session,{
          method:'PUT',
          headers:{'Content-Type':type,'Content-Range':`bytes ${offset}-${end-1}/${blob.size}`},
          body:blob.slice(offset,end)
        });
        if(res.status===308){
          const match=(res.headers.get('Range')||'').match(/bytes=0-(\d+)/);
          offset=match?Number(match[1])+1:end;
          sent=true;
          continue;
        }
        if(res.ok){
          const uploaded=await res.json();
          if(!uploaded.id)throw new Error('Drive가 업로드 완료 파일 ID를 반환하지 않았습니다.');
          return uploaded;
        }
        const errorText=await res.text().catch(()=>'');
        if(![429,500,502,503,504].includes(res.status))
          throw new Error(`Drive 업로드 오류 ${res.status}: ${errorText.slice(0,200)}`);
        throw new Error(`일시적 Drive 업로드 오류 ${res.status}`);
      }catch(err){
        if(err.name==='DriveAuthError')throw err;
        // 실패한 청크를 무조건 다시 보내지 않고 Drive에 수신 상태를 먼저 조회합니다.
        try{
          const progress=await getResumableUploadProgress(session,blob.size);
          if(progress.complete){
            if(!progress.complete.id)throw new Error('Drive 업로드 응답에 파일 ID가 없습니다.');
            return progress.complete;
          }
          offset=progress.offset;
          if(offset>=end){sent=true;continue;}
        }catch(checkErr){
          if(checkErr.name==='DriveAuthError')throw checkErr;
          console.warn('Drive 업로드 복구 확인 실패:',checkErr);
          if(attempt===DRIVE_UPLOAD_RETRY_LIMIT-1)throw err;
        }
        if(attempt===DRIVE_UPLOAD_RETRY_LIMIT-1)throw err;
        await driveUploadDelay(650*(attempt+1));
      }
    }
  }
  // 308만 받고 끝난 드문 경우, 서버에서 완료 상태를 최종 확인합니다.
  const result=await getResumableUploadProgress(session,blob.size);
  if(result.complete?.id)return result.complete;
  throw new Error('Google Drive 업로드가 끝까지 확인되지 않았습니다. 저장을 다시 눌러주세요.');
}

async function uploadDataFile(){
  const folderId=await ensureDriveFolder();
  const serialized=JSON.stringify(makePersistableState(),null,2);
  const blob=new Blob([serialized],{type:'application/json'});
  if(gdriveDataFileId){
    await driveFetch(`https://www.googleapis.com/upload/drive/v3/files/${gdriveDataFileId}?uploadType=media`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:blob});
  }else{
    const f=await uploadBlobToDrive(blob,DRIVE_DATA_FILE_NAME,'application/json',folderId);gdriveDataFileId=f.id;
  }
  if(!gdriveDataFileId)throw new Error('Google Drive가 데이터 파일 ID를 반환하지 않았습니다.');
  // HTTP 성공 응답뿐 아니라 실제 Drive에 저장된 JSON을 다시 조회해 확인합니다.
  try{
    const checked=await driveFetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(gdriveDataFileId)}?alt=media`,{cache:'no-store'});
    if((await checked.text())!==serialized)throw new Error('Drive에 기록된 내용이 현재 저장 내용과 다릅니다.');
  }catch(error){
    throw new Error(`Drive가 목록 전송을 받았지만 저장 내용을 확인하지 못했습니다. ${error.message}`);
  }
  return true;
}

// 새로고침 전후 모두 로컬 IndexedDB에서 원본 파일을 복구해 Drive에 저장합니다.
// 기존에 성공한 슬라이드는 재업로드하지 않으므로 부분 실패 뒤 재시도가 가능합니다.
let driveSaveBusy=false;
async function saveDriveFromButton(){
  if(driveSaveBusy||driveSignInBusy||copyDriveLoading||aiSyncBusy)return saveToDrive();
  const button=$('gdrive-save-btn');
  clearTimeout(saveDriveFromButton.resetTimer);
  button.disabled=true;
  button.textContent='저장 중…';
  try{
    button.textContent=await saveToDrive()?'✓ 저장 완료':'다시 저장';
  }finally{
    button.disabled=false;
    saveDriveFromButton.resetTimer=setTimeout(()=>{button.textContent='Drive 저장';},2400);
  }
}

async function saveToDrive(silent=false){
  if(driveSaveBusy||driveSignInBusy||copyDriveLoading||aiSyncBusy){if(!silent)showToast('Drive 작업이 진행 중입니다. 완료 후 다시 눌러 주세요.','');return false;}
  driveSaveBusy=true;
  let currentMedia='';
  let authenticating=true;
  let completed=0;
  let aiMergeWarning='';
  let localSaveWarning='';
  const saveLocalBestEffort=()=>{
    try{saveLocal();return true;}catch(error){
      localSaveWarning=describeStorageError(error);
      console.warn('Drive 작업 중 브라우저 저장 실패:',error);
      return false;
    }
  };
  try{
    if(!currentDriveToken()){
      if(silent)throw driveReconnectError();
      const authorization=requestDriveToken();
      showStorageFeedback('Google 인증창에서 기존 Drive 계정을 선택해 주세요. 인증 후 저장을 시작합니다.');
      await authorization;
    }
    authenticating=false;
    currentMedia='Drive 폴더 확인';
    showStorageFeedback('Google Drive에 저장 중입니다…');
    const localCacheResults=await cachePendingLocalFiles();
    if(localCacheResults.some(x=>x.status==='rejected')){
      console.warn('브라우저 원본 캐시 저장 실패 · Drive 원본 업로드는 계속 시도합니다.');
    }
    await ensureDriveFolder();

    const pending=[];
    items.forEach(it=>{
      if((it.type==='image'||it.type==='video')&&!it.driveFileId&&(it._file||it.localBlobKey))
        pending.push({media:it,label:it.title||it.fileName||'단일 파일'});
      if(it.type==='carousel'){
        (it.carousel||[]).forEach((slide,index)=>{
          if(!slide.driveFileId && (slide._file||slide.localBlobKey))
            pending.push({media:slide,label:`${it.title||'캐러셀'} (${index+1}/${it.carousel.length})`});
        });
      }
    });

    for(const {media,label} of pending){
      currentMedia=label;
      const blob=media._file||await getLocalBlob(media.localBlobKey);
      if(!blob)throw new Error(`${label}: 브라우저에 원본 파일이 없습니다. 이미지 원본을 다시 첨부해 주세요.`);
      const f=await uploadBlobToDrive(blob,media.fileName||label,media.mimeType||blob.type||'application/octet-stream');
      media.driveFileId=f.id;
      media.mimeType=f.mimeType||media.mimeType;
      media.thumbnailLink=f.thumbnailLink||media.thumbnailLink||'';
      delete media._file;
      completed++;
      // 부분 성공 상태를 즉시 로컬 저장하여 다음 재시도에서 중복 업로드 방지.
      saveLocalBestEffort();
    }

    // 원본 레퍼런스 업로드 후 비주얼 복사본의 Drive 파일을 공유하여 중복 업로드 방지.
    shareOriginalMediaInVisual();
    // 비주얼만 별도 업로드한 미디어는 기존 방식으로 보관.
    for(const it of visualItems){
      if(it.driveFileId||it.type==='link'||it.type==='carousel')continue;
      currentMedia='비주얼 보관함: '+(it.title||it.fileName||it.id);
      const blob=it._file||await getLocalBlob(it.localBlobKey);
      if(!blob)throw new Error(currentMedia+' 원본 파일을 찾지 못했습니다.');
      const folder=await ensureVisualAssetFolder();
      const uploaded=await uploadBlobToDrive(blob,it.fileName||it.title||it.id,it.mimeType||blob.type||'application/octet-stream',folder);
      it.driveFileId=uploaded.id;
      it.mimeType=uploaded.mimeType||it.mimeType;
      it.thumbnailLink=uploaded.thumbnailLink||it.thumbnailLink||'';
      delete it._file;
      completed++;
      saveLocalBestEffort();
    }
    if(visualItems.some(it=>(it.type==='image'||it.type==='video')&&it.localBlobKey&&!it.driveFileId))
      throw new Error('비주얼 보관함 원본 업로드가 완료되지 않았습니다.');
    if(visualItems.some(it=>it.type==='carousel'&&(it.carousel||[]).some(sl=>sl.localBlobKey&&!sl.driveFileId)))
      throw new Error('비주얼 보관함 캐러셀 원본 저장을 확인하지 못했습니다.');
    // 아직 원본이 업로드되지 않은 미디어가 있으면 JSON만 먼저 저장하지 않습니다.
    const missing=[];
    items.forEach(it=>{
      if((it.type==='image'||it.type==='video')&&it.localBlobKey&&!it.driveFileId)missing.push(it.title||it.fileName||it.id);
      if(it.type==='carousel') (it.carousel||[]).forEach(slide=>{
        if(slide.localBlobKey&&!slide.driveFileId)missing.push(slide.fileName||slide.id);
      });
    });
    if(missing.length)throw new Error(`업로드하지 못한 이미지 ${missing.length}개가 있습니다. (${missing[0]})`);

    currentMedia='Drive의 상세페이지 AI 결과 병합';
    // Apps Script가 Drive에 쓴 AI 상태를 최신 기준으로 가져와, 로컬 저장이 결과를 되돌리지 않도록 합니다.
    const existing=await findDriveFile(DRIVE_DATA_FILE_NAME,'application/json',gdriveFolderId);
    if(existing){
      gdriveDataFileId=existing.id; // 기존 파일이 있으면 반드시 UPDATE. 동일한 이름의 JSON 중복 생성을 방지.
      try{
        const snapshot=await getPdpDriveAnalysisSnapshot();
        if(mergePdpAiFromDrive(snapshot.items))saveLocalBestEffort();
      }catch(error){
        if(error.name==='DriveAuthError')throw error;
        // 상세페이지 AI 전용 JSON이 손상/미연결이어도 일반 레퍼런스 저장은 독립적으로 진행합니다.
        aiMergeWarning=String(error?.message||error).slice(0,150);
        console.warn('상세페이지 AI 결과 병합 생략 · 일반 레퍼런스 저장 계속:',error);
      }
    }
    currentMedia='레퍼런스 목록(JSON)';
    await uploadDataFile();
    currentMedia='비주얼 보관함 목록(JSON)';
    await uploadVisualIndexToDrive();
    // 매체 및 JSON이 Drive에 안전하게 업로드된 다음에만 삭제 예약을 처리합니다.
    const pendingDeleteIds=orphanMediaIds([...getDeletedDriveIds()]);
    if(pendingDeleteIds.length){
      const results=await Promise.allSettled(pendingDeleteIds.map(deleteDriveFile));
      const failed=pendingDeleteIds.filter((_,i)=>results[i].status==='rejected');
      persistDeletedDriveIds(new Set(failed));
      if(failed.length){
        setManualDrivePending(true);
        const reconnect=results.some(result=>result.status==='rejected'&&result.reason?.name==='DriveAuthError');
        const message=`레퍼런스는 Drive에 저장했습니다. 삭제 예약 ${failed.length}개가 남았습니다.`;
        showStorageFeedback(message+(reconnect?' '+driveReconnectError().message:''),'warning');
        if(!silent)showToast(message,'');
        return false;
      }
    }
    // 과거 버전에서 예약된 삭제 중 현재 다른 보관함에서 쓰는 파일은 제거하지 않습니다.
    if(!pendingDeleteIds.length&&getDeletedDriveIds().size)persistDeletedDriveIds(new Set());
    saveLocalBestEffort();
    setManualDrivePending(!!localSaveWarning);
    const notes=[aiMergeWarning?'상세페이지 AI 결과 자동 병합을 건너뛰었습니다. 결과 반영 버튼에서 별도 확인해 주세요.':'',localSaveWarning].filter(Boolean);
    if(notes.length){
      showStorageFeedback('Drive 파일 저장·검증 완료. '+notes.join(' '),localSaveWarning?'error':'warning');
      if(!silent)showToast('Drive 저장 완료 · 일부 추가 확인 필요','success');
    }else{
      showStorageFeedback('Google Drive 저장 및 재확인 완료 · 브라우저와 Drive에 모두 반영했습니다.','success');
      if(!silent)showToast(`Google Drive 저장·검증 완료${completed?` · 미디어 ${completed}개 업로드`:''}`,'success');
    }
    return true;
  }catch(e){
    console.error('Google Drive 수동 저장 실패:',{step:currentMedia,completed,error:e});
    setManualDrivePending(true);
    const prefix=authenticating?'Google 인증 실패 · Drive 전송 시작 전':e.name==='DriveAuthError'?'Google 연결 만료 · Drive 저장 중단':`Drive 저장 확인 실패 · ${currentMedia}`;
    const msg=e instanceof TypeError && /fetch/i.test(e.message)?'네트워크 연결과 Google Drive 요청 차단 여부를 확인해 주세요.':(e.message||'알 수 없는 오류');
    showStorageFeedback(`${prefix} · ${msg}`,'error');
    if(!silent)showToast(authenticating?'Google 인증 실패 · 하단 안내를 확인해 주세요.':'Drive 저장 미완료 · 하단 안내를 확인해 주세요.','error');
    return false;
  }finally{driveSaveBusy=false;}
}

async function syncItemsWithDriveAssets(){
  const assetFolderId=await ensureAssetFolder();
  const deleted=getDeletedDriveIds();
  const files=(await listDriveFilesRecursive(assetFolderId)).filter(f=>isDriveMediaFile(f) && !deleted.has(f.id));
  const byId=new Map(files.map(f=>[f.id,f]));
  const byName=new Map(files.map(f=>[cleanFileBase(f.name),f]));
  let linked=0, added=0;

  for(const it of items){
    if(it.driveFileId && deleted.has(it.driveFileId)) continue;
    if(it.driveFileId && byId.has(it.driveFileId)){
      const f=byId.get(it.driveFileId);
      it.mimeType=it.mimeType||f.mimeType; it.fileName=it.fileName||f.name; it.thumbnailLink=it.thumbnailLink||f.thumbnailLink||'';
    }else{
      const candidates=[it.fileName,it.title,fileNameFromUrl(it.src),fileNameFromUrl(it.sourceUrl)].filter(Boolean).map(cleanFileBase);
      const hit=candidates.map(k=>byName.get(k)).find(Boolean);
      if(hit){
        it.driveFileId=hit.id; it.mimeType=it.mimeType||hit.mimeType; it.fileName=it.fileName||hit.name; it.thumbnailLink=it.thumbnailLink||hit.thumbnailLink||'';
        if(!it.type || it.type==='link') it.type=hit.mimeType.startsWith('video/')?'video':'image';
        linked++;
      }
    }
    if(Array.isArray(it.carousel)){
      for(const slide of it.carousel){
        if(slide.driveFileId && deleted.has(slide.driveFileId)) continue;
        if(slide.driveFileId && byId.has(slide.driveFileId)){
          const f=byId.get(slide.driveFileId);
          slide.mimeType=slide.mimeType||f.mimeType; slide.fileName=slide.fileName||f.name; slide.thumbnailLink=slide.thumbnailLink||f.thumbnailLink||'';
          continue;
        }
        const sc=[slide.fileName,slide.title,fileNameFromUrl(slide.src),fileNameFromUrl(slide.sourceUrl)].filter(Boolean).map(cleanFileBase);
        const sh=sc.map(k=>byName.get(k)).find(Boolean);
        if(sh){
          slide.driveFileId=sh.id; slide.mimeType=slide.mimeType||sh.mimeType; slide.fileName=slide.fileName||sh.name; slide.thumbnailLink=slide.thumbnailLink||sh.thumbnailLink||'';
          linked++;
        }
      }
    }
  }

  // 서로 다른 ID의 콘텐츠가 같은 MD5를 갖더라도, 메모·태그·컬렉션이 다를 수 있습니다.
  // 자동 삭제로 사용자의 저장 기록이 사라지는 것을 막기 위해 비파괴적으로 보존합니다.
  const merged=0;

  const existing=new Set();
  const existingMd5=new Set();
  items.forEach(it=>{
    if(it.driveFileId){ existing.add(it.driveFileId); const f=byId.get(it.driveFileId); if(f?.md5Checksum) existingMd5.add(f.md5Checksum); }
    if(Array.isArray(it.carousel)) it.carousel.forEach(s=>{ if(s.driveFileId){ existing.add(s.driveFileId); const f=byId.get(s.driveFileId); if(f?.md5Checksum) existingMd5.add(f.md5Checksum); } });
  });
  files.forEach(f=>{
    if(existing.has(f.id)) return;
    // 파일 ID는 다르지만 이미 등록된 아이템과 내용이 완전히 같은 파일(중복 업로드된 사본)이면 새로 추가하지 않음.
    if(f.md5Checksum && existingMd5.has(f.md5Checksum)) return;
    items.push(fileToDriveItem(f)); existing.add(f.id); if(f.md5Checksum) existingMd5.add(f.md5Checksum); added++;
  });
  buildCarouselGroupsFromLooseAssets();
  removeItemsThatAreCarouselSlides();
  return {linked,added,merged,total:files.length};
}

async function loadFromDrive(){
  if(copyDriveLoading||driveSaveBusy||driveSignInBusy){showToast('Drive 작업이 진행 중입니다.','error');return false;}
  if(!currentDriveToken()){showStorageFeedback(driveReconnectError().message,'error');return false;}
  if(isManualDrivePending() && !confirm('Drive에 저장되지 않은 로컬 변경사항이 있습니다.\nDrive 데이터를 불러오면 로컬 변경사항이 사라질 수 있습니다. 계속할까요?')) return false;
  if(!confirmCopyDraftDiscard()) return false;
  const previousPendingDeletes=getDeletedDriveIds();
  copyDriveLoading=true;
  const previousCopies=copyNotes.map(note=>({...note}));
  const previousVisualItems=visualItems;
  let legacyCopiesKept=false;
  let visualLocalKept=false;
  try{
    // 명시적으로 불러오기를 선택한 경우 로컬 삭제 예약은 임시 해제합니다.
    // 불러오기 실패 시 기존 삭제 예약을 복원합니다.
    persistDeletedDriveIds(new Set());
    ensureDriveToken(); await ensureDriveFolder(); await ensureAssetFolder();
    const f=await findDriveFile(DRIVE_DATA_FILE_NAME,'application/json',gdriveFolderId);
    const deleted=new Set();
    if(f){
      gdriveDataFileId=f.id;
      const data=await (await driveFetch(`https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`)).json();
      groups=Array.isArray(data.groups)?data.groups:[];
      categories=Array.isArray(data.categories)?data.categories:[];
      items=Array.isArray(data.items)?data.items.map(normalizeItem):[];
      if(Array.isArray(data.copyNotes)) copyNotes=normalizeCopyNotes(data.copyNotes);
      else legacyCopiesKept=copyNotes.length>0; // 구버전 Drive 파일은 로컬 카피를 지우지 않는다.
    }else{ groups=[]; categories=[]; items=[]; legacyCopiesKept=copyNotes.length>0; }
    items=items.filter(it=>!collectDriveIdsFromItem(it).some(id=>deleted.has(id)));
    visualLocalKept=await loadVisualIndexFromDrive();
    if(migrateLegacyVisualAssignments())visualLocalKept=true;
    const sync=await syncItemsWithDriveAssets();
    normalizeCategoryGroups();
    ensureDefaultTaxonomy();
    saveLocal();
    persistDeletedDriveIds(new Set());
    setManualDrivePending(legacyCopiesKept||visualLocalKept);
    resetCopyForm();
    renderAll();
    if(legacyCopiesKept) $('copy-form-status').textContent='기존 Drive 파일에 카피 항목이 없어 로컬 카피를 유지했습니다. Drive에 저장해 주세요.';
    showToast(`Drive 불러오기 완료 · 에셋 ${sync.total}개 / 연결 ${sync.linked}개 / 추가 ${sync.added}개${sync.merged?` / 중복 정리 ${sync.merged}개`:''}`,'success');
    return true;
  }catch(e){ copyNotes=previousCopies;visualItems=previousVisualItems;renderCopies();console.error(e);persistDeletedDriveIds(previousPendingDeletes);showStorageFeedback('Drive 불러오기 실패 · '+(e.message||'알 수 없는 오류'),'error');return false; }finally{copyDriveLoading=false;}
}

// Google Apps Script performs analysis independently. This static site only imports its Drive results.
let aiSyncBusy=false;
function updateAiClassificationStats(){
  const el=$('ai-classification-stats'); if(!el)return;
  const total=items.length, classified=items.filter(isClassified).length;
  const eligible=items.filter(it=>(it.type==='image'&&!!it.driveFileId)||(it.type==='carousel'&&Array.isArray(it.carousel)&&it.carousel.some(s=>!!s.driveFileId)));
  const pending=eligible.filter(it=>!isClassified(it)).length;
  el.textContent=`전체 ${total}개 · 분류 완료 ${classified}개 · 분석 가능 미분류 ${pending}개`;
}
// The editor link is public routing information, never store an API key here.
const AI_SCRIPT_PROJECT_URL_KEY='refboard_apps_script_project_url';
function validateAiScriptProjectUrl(raw){
  try {
    const u=new URL(String(raw||'').trim());
    if(u.protocol!=='https:'||u.hostname!=='script.google.com')return '';
    if(!/^\/home\/projects\/[A-Za-z0-9_-]+(?:\/edit)?\/?$/.test(u.pathname))return '';
    return `https://script.google.com${u.pathname.replace(/\/$/,'')}${u.pathname.endsWith('/edit')?'':'/edit'}`;
  }catch(_){return '';}
}
function setAiScriptProjectUrl(){
  const prev=localStorage.getItem(AI_SCRIPT_PROJECT_URL_KEY)||'';
  const entered=window.prompt('Apps Script 프로젝트 편집기 주소를 붙여넣으세요.\n예: https://script.google.com/home/projects/프로젝트ID/edit\n(취소하면 변경하지 않습니다.)',prev);
  if(entered===null)return;
  if(!entered.trim()){
    localStorage.removeItem(AI_SCRIPT_PROJECT_URL_KEY);
    showToast('프로젝트 주소 연결을 해제했습니다.');return;
  }
  const url=validateAiScriptProjectUrl(entered);
  if(!url){showToast('Apps Script 편집기 URL 형식을 확인하세요.','error');return;}
  localStorage.setItem(AI_SCRIPT_PROJECT_URL_KEY,url);
  const msg=$('ai-sync-message');if(msg)msg.textContent='프로젝트 주소를 저장했습니다. Apps Script 열기 버튼으로 바로 이동할 수 있습니다.';
  showToast('Apps Script 프로젝트 연결 완료','success');
}
function openAiScriptConsole(){
  const url=localStorage.getItem(AI_SCRIPT_PROJECT_URL_KEY);
  if(!url||!validateAiScriptProjectUrl(url)){
    setAiScriptProjectUrl();
    const saved=localStorage.getItem(AI_SCRIPT_PROJECT_URL_KEY);
    if(!saved){return;}
    // A popup after prompt can be blocked; inform the user and allow a second click.
    const msg=$('ai-sync-message');if(msg)msg.textContent='프로젝트 주소 연결 완료. Apps Script 열기를 다시 누르면 편집기로 이동합니다.';
    return;
  }
  window.open(url,'_blank','noopener,noreferrer');
  const msg=$('ai-sync-message');if(msg)msg.textContent='Apps Script에서 classifyNextBatch를 실행하고, 완료 후 여기서 AI 분류 결과 반영을 누르세요.';
  if(collectionPage==='detailPages'&&$('pdp-ai-sync-note'))$('pdp-ai-sync-note').textContent='Apps Script에서 pdpClassifyNextBatch를 실행한 후 ‘AI 결과 반영’을 누르세요. 영상은 직접 분류합니다.';
}
async function syncAiClassificationResults(){
  if(aiSyncBusy)return;
  if(driveSaveBusy||driveSignInBusy||copyDriveLoading)return;
  if(!currentDriveToken()){
    const msg=$('ai-sync-message');if(msg)msg.textContent='먼저 상단 Google 연결 버튼으로 Drive 로그인한 후 다시 시도하세요.';
    showToast('먼저 Google Drive에 연결하세요.','error');return;
  }
  const before=new Map(items.map(it=>[it.id,JSON.stringify(it.facets||{})]));
  const button=$('ai-sync-button'),pdpButton=$('pdp-sync-ai-btn'), msg=$('ai-sync-message');
  aiSyncBusy=true;if(button){button.disabled=true;button.textContent='불러오는 중…';}
  if(pdpButton){pdpButton.disabled=true;pdpButton.textContent='불러오는 중…';}
  if(collectionPage==='detailPages'&&$('pdp-ai-sync-note'))$('pdp-ai-sync-note').textContent='Drive의 최신 결과를 가져오는 중입니다.';
  if(msg)msg.textContent='Google Drive의 최신 분류 결과를 가져오는 중입니다. 이 작업은 GPT 분석을 실행하지 않습니다.';
  try{
    const ok=await loadFromDrive();
    if(!ok)throw new Error('Drive 불러오기에 실패했습니다.');
    const changed=items.filter(it=>before.has(it.id)&&before.get(it.id)!==JSON.stringify(it.facets||{})).length;
    const newlyClassified=items.filter(it=>before.has(it.id)&&before.get(it.id)===JSON.stringify({})&&isClassified(it)).length;
    updateAiClassificationStats();
    if(msg)msg.textContent=`최신 결과 반영 완료 · 분류 태그 변경 ${changed}개${newlyClassified?` · 신규 분류 ${newlyClassified}개`:''}. 변경이 없다면 Apps Script에서 분류 저장이 완료되었는지 확인하세요.`;
  }catch(err){if(msg)msg.textContent=err.message||'분류 결과 반영 중 오류가 발생했습니다.';
    if(collectionPage==='detailPages'&&$('pdp-ai-sync-note'))$('pdp-ai-sync-note').textContent=err.message||'Drive 결과 반영에 실패했습니다.';}
  finally{aiSyncBusy=false;if(button){button.disabled=false;button.textContent='↻ AI 분류 결과 반영';}
    if(pdpButton){pdpButton.disabled=false;pdpButton.textContent='결과 반영';}}
}

// ─── Image Lazy Loading & Drive API Fetcher ───
function runDriveFetchQueue(){
  while(driveFetchActive<DRIVE_FETCH_CONCURRENCY && driveFetchQueue.length){
    const job=driveFetchQueue.shift();
    driveFetchActive++;
    job.task()
      .then(job.resolve)
      .catch(job.reject)
      .finally(()=>{ driveFetchActive--; runDriveFetchQueue(); });
  }
}

function enqueueDriveJob(task, priority=false){
  return new Promise((resolve,reject)=>{
    const job={task,resolve,reject};
    if(priority) driveFetchQueue.unshift(job);
    else driveFetchQueue.push(job);
    runDriveFetchQueue();
  });
}

async function fetchDriveMediaBlobRaw(fileId,mimeType=''){
  const res=await driveFetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`);
  const blob=await res.blob();
  return blob.type ? blob : new Blob([blob],{type:mimeType||'application/octet-stream'});
}

async function getDriveBlob(fileId,mimeType='',priority=false){
  if(!fileId) return null;
  if(objectBlobCache.has(fileId)) return objectBlobCache.get(fileId);
  if(driveBlobPromiseCache.has(fileId)) return driveBlobPromiseCache.get(fileId);
  const promise=enqueueDriveJob(async()=>{
    const blob=await fetchDriveMediaBlobRaw(fileId,mimeType);
    objectBlobCache.set(fileId,blob);
    return blob;
  }, priority).finally(()=>driveBlobPromiseCache.delete(fileId));
  driveBlobPromiseCache.set(fileId,promise);
  return promise;
}

async function getDriveObjectURL(fileId,mimeType='',priority=false){
  if(!fileId) return '';
  const cacheKey='drive:'+fileId;
  if(objectUrlCache.has(cacheKey)) return objectUrlCache.get(cacheKey);
  if(objectUrlPromiseCache.has(cacheKey)) return objectUrlPromiseCache.get(cacheKey);
  const promise=getDriveBlob(fileId,mimeType,priority).then(blob=>{
    if(!blob) return '';
    const url=URL.createObjectURL(blob);
    objectUrlCache.set(cacheKey,url);
    return url;
  }).finally(()=>objectUrlPromiseCache.delete(cacheKey));
  objectUrlPromiseCache.set(cacheKey,promise);
  return promise;
}


function optimizeDriveThumbnailLink(thumbnailLink='', size=CARD_THUMB_SIZE){
  if(!thumbnailLink) return '';
  let url=String(thumbnailLink);
  // Google Drive thumbnailLink often ends with =s220. Force a small card-sized image.
  if(/[?&]sz=/.test(url)) return url.replace(/([?&]sz=)w?\d+/,'$1w'+size);
  if(/=s\d+(-c)?(?:$|&)/.test(url)) return url.replace(/=s\d+(-c)?/, '=s'+size);
  if(/=w\d+/.test(url)) return url.replace(/=w\d+/, '=w'+size);
  return url + (url.includes('=') ? '' : '=s'+size);
}

async function fetchDriveThumbnail(url){
  const target=new URL(url);
  if(target.protocol!=='https:' || target.port || target.username || target.password ||
     !/^(lh\d+\.googleusercontent\.com|drive\.google\.com)$/.test(target.hostname))return null;
  // Thumbnail links can expire before the Drive API token does.
  return fetch(target.href,{headers:{Authorization:`Bearer ${ensureDriveToken()}`}});
}

function setMediaLoaded(el){
  if(!el) return;
  el.classList.remove('media-loading');
  el.classList.add('media-ready');
}

function setMediaLoadError(el){
  if(!el) return;
  el.classList.remove('media-loading');
  el.classList.add('media-error');
}

function tuneCardImageElement(img, priority=false){
  if(!img) return;
  img.loading = priority ? 'eager' : 'lazy';
  img.decoding = 'async';
  img.fetchPriority = priority ? 'high' : 'low';
  img.width = CARD_THUMB_SIZE;
  img.height = CARD_THUMB_SIZE;
  img.sizes = '(max-width: 720px) 42vw, 150px';
  img.onload = () => setMediaLoaded(img);
}

async function getPersistedDriveThumbURL(fileId){
  if(!fileId) return '';
  return await getLocalBlobObjectURL(DRIVE_THUMB_CACHE_PREFIX + fileId);
}

async function getDriveThumbnailObjectURL(fileId,mimeType='',thumbnailLink='',priority=false){
  if(!fileId) return '';
  const cacheKey='thumb:'+fileId+':s'+CARD_THUMB_SIZE;
  if(objectUrlCache.has(cacheKey)) return objectUrlCache.get(cacheKey);
  if(thumbUrlPromiseCache.has(cacheKey)) return thumbUrlPromiseCache.get(cacheKey);

  const promise=(async()=>{
    // 1) 이전 세션에서 저장된 작은 썸네일부터 확인 → 재접속 시 즉시 표시
    const persisted=await getPersistedDriveThumbURL(fileId);
    if(persisted){
      objectUrlCache.set(cacheKey,persisted);
      return persisted;
    }

    // 2) Drive thumbnailLink를 카드 크기에 맞게 축소해서 요청
    return enqueueDriveJob(async()=>{
      const smallThumb=optimizeDriveThumbnailLink(thumbnailLink, CARD_THUMB_SIZE);
      if(smallThumb){
        try{
          const res=await fetchDriveThumbnail(smallThumb);
          if(res?.ok){
            const blob=await res.blob();
            if(blob && blob.size){
              const url=URL.createObjectURL(blob);
              objectUrlCache.set(cacheKey,url);
              // 다음에 켰을 때 바로 보이도록 작은 썸네일만 IndexedDB에 저장
              saveLocalBlob(DRIVE_THUMB_CACHE_PREFIX + fileId, blob, {fileId, mimeType, thumbSize:CARD_THUMB_SIZE}).catch(()=>{});
              return url;
            }
          }
        }catch(e){
          if(e.name==='DriveAuthError')throw e;
          console.warn('Drive thumbnail fallback to media:', e);
        }
      }

      // 3) 썸네일이 없는 예외 케이스만 원본으로 fallback
      const blob=await fetchDriveMediaBlobRaw(fileId,mimeType);
      objectBlobCache.set(fileId,blob);
      const url=URL.createObjectURL(blob);
      objectUrlCache.set(cacheKey,url);
      objectUrlCache.set('drive:'+fileId,url);
      return url;
    }, priority);
  })().finally(()=>thumbUrlPromiseCache.delete(cacheKey));

  thumbUrlPromiseCache.set(cacheKey,promise);
  return promise;
}

function loadDriveImageElement(img, priority=false){
  const fileId = img?.dataset?.driveId;
  if(!fileId) return Promise.resolve('');
  img.classList.add('media-loading');
  return getDriveThumbnailObjectURL(fileId, img.dataset.mimeType || '', img.dataset.driveThumb || '', priority)
    .then(url => {
      if(url && img.src !== url) img.src = url;
      return url;
    })
    .catch(err => {
      console.warn('Drive image load failed:', err);
      if(isMissingDriveFileError(err)) handleUnrecoverableMediaError(img);
      else setMediaLoadError(img);
      return '';
    })
    .finally(()=>img.classList.remove('media-loading'));
}

function openLocalBlobDb(){
  if(!('indexedDB' in window)) return Promise.reject(new Error('IndexedDB를 사용할 수 없습니다.'));
  if(localBlobDbPromise) return localBlobDbPromise;
  localBlobDbPromise=new Promise((resolve,reject)=>{
    const req=indexedDB.open(LOCAL_MEDIA_DB_NAME,1);
    req.onupgradeneeded=()=>{
      const db=req.result;
      if(!db.objectStoreNames.contains(LOCAL_MEDIA_STORE_NAME)) db.createObjectStore(LOCAL_MEDIA_STORE_NAME,{keyPath:'key'});
    };
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
  return localBlobDbPromise;
}

async function saveLocalBlob(key,blob,meta={}){
  if(!key||!blob) return;
  try{
    const db=await openLocalBlobDb();
    await new Promise((resolve,reject)=>{
      const tx=db.transaction(LOCAL_MEDIA_STORE_NAME,'readwrite');
      tx.objectStore(LOCAL_MEDIA_STORE_NAME).put({key,blob,meta,ts:Date.now()});
      tx.oncomplete=resolve;
      tx.onerror=()=>reject(tx.error);
    });
  }catch(e){ console.warn('로컬 미디어 캐시 저장 실패:', e); throw e; }
}

async function getLocalBlob(key){
  if(!key) return null;
  try{
    const db=await openLocalBlobDb();
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction(LOCAL_MEDIA_STORE_NAME,'readonly');
      const req=tx.objectStore(LOCAL_MEDIA_STORE_NAME).get(key);
      req.onsuccess=()=>resolve(req.result?.blob||null);
      req.onerror=()=>reject(req.error);
    });
  }catch(e){ console.warn('로컬 미디어 캐시 읽기 실패:', e); return null; }
}

async function getLocalBlobObjectURL(key){
  const cacheKey='local:'+key;
  if(objectUrlCache.has(cacheKey)) return objectUrlCache.get(cacheKey);
  const blob=await getLocalBlob(key);
  if(!blob) return '';
  const url=URL.createObjectURL(blob);
  objectUrlCache.set(cacheKey,url);
  return url;
}

function cachePendingLocalFiles(){
  const jobs=[];
  const collect=(media)=>{
    if(media?._file && media.localBlobKey) jobs.push(saveLocalBlob(media.localBlobKey,media._file,{fileName:media.fileName||media.title||'',mimeType:media.mimeType||media._file.type||''}));
  };
  items.forEach(it=>{
    collect(it);
    if(Array.isArray(it.carousel)) it.carousel.forEach(collect);
  });
  visualItems.forEach(collect);
  return Promise.allSettled(jobs);
}

const driveImageObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach(entry => {
    if(entry.isIntersecting){
      const img = entry.target;
      if(img?.dataset?.driveId){
        observer.unobserve(img);
        loadDriveImageElement(img, false);
      }
    }
  });
}, { rootMargin: '320px', threshold: 0.01 });

// 외부 URL 이미지용 lazy observer — src 세팅 자체를 뷰포트 진입 시점까지 지연
const srcLazyObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach(entry => {
    if(entry.isIntersecting){
      const img = entry.target;
      const lazySrc = img.dataset.lazySrc;
      const lazyFallbackId = img.dataset.lazyFallbackId;
      const lazyFallbackMime = img.dataset.lazyFallbackMime;
      const lazyFallbackThumb = img.dataset.lazyFallbackThumb || '';
      if(lazySrc){
        observer.unobserve(img);
        img.classList.add('media-loading');
        img.onerror = lazyFallbackId ? () => {
          img.onerror = null;
          img.dataset.driveId = lazyFallbackId;
          img.dataset.mimeType = lazyFallbackMime || '';
          img.dataset.driveThumb = lazyFallbackThumb;
          loadDriveImageElement(img, false);
        } : () => handleUnrecoverableMediaError(img);
        img.onload = () => setMediaLoaded(img);
        img.src = lazySrc;
      }
    }
  });
}, { rootMargin: '240px', threshold: 0.01 });

function markMediaElement(el,ownerId,mediaId=''){
  if(!el) return;
  el.dataset.ownerId=ownerId||'';
  el.dataset.mediaId=mediaId||'';
}

// 드라이브에 실제로 존재하지 않는 미디어는 자동 삭제하지 않고,
// 카드에 경고 배지를 띄워 사용자가 직접 확인 후 삭제하도록 합니다.
function handleUnrecoverableMediaError(el){
  setMediaLoadError(el);
  showMissingMediaWarning(el);
}

function showMissingMediaWarning(el){
  if(!el) return;
  const ownerId=el.dataset?.ownerId||'';
  if(!ownerId) return;
  const mediaId=el.dataset?.mediaId||'';
  const host=el.closest('.ref-card') || el.closest('#detail-media') || el.parentElement;
  if(!host || host.querySelector(`.media-missing-warning[data-media-id="${mediaId}"]`)) return;

  const warn=document.createElement('div');
  warn.className='media-missing-warning';
  warn.dataset.mediaId=mediaId;
  warn.innerHTML=`<span>⚠ Drive에서 파일을 찾을 수 없어요</span><button type="button">삭제</button>`;
  warn.querySelector('button').onclick=(e)=>{ e.stopPropagation(); removeMissingMedia(ownerId,mediaId); };
  host.style.position = host.style.position || 'relative';
  host.appendChild(warn);
}

function removeMissingMedia(ownerId,mediaId){
  const it=items.find(x=>x.id===ownerId);
  if(!it) return;
  if(!confirm('Drive 원본을 찾을 수 없는 파일이에요. 이 항목을 삭제할까요?')) return;

  if(it.type==='carousel' && mediaId){
    it.carousel=(it.carousel||[]).filter(sl=>sl.id!==mediaId);
    if(!it.carousel.length) items=items.filter(x=>x.id!==ownerId);
  }else{
    items=items.filter(x=>x.id!==ownerId);
  }
  if(selectedId && !items.some(x=>x.id===selectedId)){ selectedId=null; $('detail-panel')?.classList.remove('open'); }
  saveLocal();
  renderAll();
  if(selectedId) renderDetail();
  showToast('삭제 완료','success');
}

function isMissingDriveFileError(err){
  return /(?:요청 실패|request failed)\s*(?:404|410)|\b(?:404|410)\b/i.test(String(err?.message||err||''));
}

// ─── Delete & Sync Logic ───
function getDeletedDriveIds(){ try{return new Set(JSON.parse(localStorage.getItem(DELETED_DRIVE_IDS_KEY)||'[]'));} catch(e){return new Set();} }
function persistDeletedDriveIds(set){localStorage.setItem(DELETED_DRIVE_IDS_KEY,JSON.stringify([...set]));}
function rememberDeletedDriveIds(ids=[]){ const set=getDeletedDriveIds(); ids.filter(Boolean).forEach(id=>set.add(id)); persistDeletedDriveIds(set); }
function collectDriveIdsFromItem(it){
  const ids=[];
  if(it?.driveFileId) ids.push(it.driveFileId);
  if(Array.isArray(it?.carousel)) it.carousel.forEach(s=>{if(s?.driveFileId) ids.push(s.driveFileId);});
  return [...new Set(ids)];
}
async function deleteDriveFile(fileId){
  if(!fileId) return;
  try{ await driveFetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,{method:'DELETE'}); }
  catch(e){ console.warn('Drive delete failed:', fileId, e); throw e; }
}
// 자동 이미지 파일명 중복 제거는 서로 다른 레퍼런스를 지울 수 있어 비활성화.
// 캐러셀의 슬라이드와 같은 Drive 파일을 쓰더라도 별도 콘텐츠 레코드는 보존합니다.
function removeItemsThatAreCarouselSlides(){return 0;}

// 💡 데이터 누락 해결: 첫 번째 슬라이드의 텍스트 정보를 마스터 카드에 상속합니다.
function buildCarouselGroupsFromLooseAssets(){
  const candidates=items.filter(it=>it.sourceType==='drive_assets' && it.type!=='carousel' && /^image\//.test(it.mimeType||''));
  const groupsByPrefix=new Map();
  for(const it of candidates){
    const name=(it.fileName||it.title||'').trim();
    const base=name.replace(/\.[^.]+$/,'');
    const m=base.match(/^(.*?)(?:[_\-\s]?)(\d{1,3})$/);
    if(!m) continue;
    const prefix=m[1].replace(/[_\-\s]+$/,'').toLowerCase();
    if(!prefix || !/carousel|캐러셀|slide|슬라이드/.test(prefix)) continue;
    if(!groupsByPrefix.has(prefix)) groupsByPrefix.set(prefix,[]);
    groupsByPrefix.get(prefix).push({...it,_sortNo:Number(m[2])});
  }
  for(const [prefix,arr] of groupsByPrefix.entries()){
    if(arr.length<2) continue;
    arr.sort((a,b)=>(a._sortNo||0)-(b._sortNo||0));
    const exists=items.some(it=>it.type==='carousel' && Array.isArray(it.carousel) && arr.some(a=>it.carousel.some(s=>s.driveFileId===a.driveFileId)));
    if(exists) continue;

    // 데이터 복원을 위해 첫 번째 이미지를 기준으로 삼습니다.
    const first = arr[0];

    const slides=arr.map(a=>({ 
      id:uid('s'), title:a.title, type:'image', src:a.src||'', previewSrc:a.previewSrc||'', 
      driveFileId:a.driveFileId||'', mimeType:a.mimeType||'', thumbnailLink:a.thumbnailLink||'', 
      fileName:a.fileName||a.title||'',
      caption:a.caption||'', hook:a.hook||'', brand:a.brand||'', cta:a.cta||'',
      visualNotes:a.visualNotes||'', contentNotes:a.contentNotes||'', notes:a.notes||'' 
    }));
    
    items.push(normalizeItem({ 
      id:uid('car'), 
      title:`${first.fileName?.replace(/[_\-\s]?\d{1,3}\.[^.]+$/,'')||'캐러셀'} 외 ${arr.length-1}개`, 
      type:'carousel', 
      carousel:slides, 
      sourceType:'drive_assets_carousel', 
      ts:Math.max(...arr.map(a=>a.ts||Date.now())),
      // 💡 여기서 기존의 카테고리, 캡션, 메모 데이터를 모두 살려냅니다.
      catIds: first.catIds||[],
      brand: first.brand||'',
      caption: first.caption||'',
      hook: first.hook||'',
      cta: first.cta||'',
      visualNotes: first.visualNotes||'',
      contentNotes: first.contentNotes||'',
      notes: first.notes||''
    }));
  }
  removeItemsThatAreCarouselSlides();
}

async function deleteItem(id){
  const ref=items.find(it=>it.id===id);if(!ref)return;
  const inVisual=visualItems.some(v=>v.originReferenceId===id);
  if(!confirm(inVisual
    ?'레퍼런스에서 삭제할까요?\n비주얼 보관함에 추가한 사본은 유지됩니다.'
    :'레퍼런스에서 삭제할까요?\n다른 곳에서 사용하지 않는 Drive 미디어만 수동 저장 시 정리됩니다.'))return;
  const oldItems=items.slice(),oldAssignments={...visualFolderAssignments},oldDeleted=getDeletedDriveIds();
  items=items.filter(it=>it.id!==id);
  delete visualFolderAssignments['reference:'+id];
  rememberDeletedDriveIds(orphanMediaIds(collectDriveIdsFromItem(ref)));
  try{saveLocal();setManualDrivePending(true);}
  catch(error){items=oldItems;visualFolderAssignments=oldAssignments;persistDeletedDriveIds(oldDeleted);showToast('삭제에 실패했습니다.','error');return;}
  bulkSelectedIds.delete(id);
  if(selectedId===id)closeDetail();
  renderAll();
  showToast('레퍼런스 삭제 완료 · 비주얼 보관함은 유지','success');
}
async function deleteAllItems(){
  const refs=referenceItems();
  if(!refs.length)return showToast('삭제할 레퍼런스가 없습니다.','error');
  if(!confirm('레퍼런스 '+refs.length+'개를 모두 삭제할까요?\n비주얼 보관함은 그대로 유지됩니다.'))return;
  const oldItems=items.slice(),oldDeleted=getDeletedDriveIds();
  const ids=refs.flatMap(it=>collectDriveIdsFromItem(it));
  items=items.filter(isDetailPageItem);
  rememberDeletedDriveIds(orphanMediaIds(ids));
  try{saveLocal();setManualDrivePending(true);}
  catch(error){items=oldItems;persistDeletedDriveIds(oldDeleted);showToast('삭제 저장에 실패했습니다.','error');return;}
  bulkSelectedIds.clear();selectedId=null;$('detail-panel')?.classList.remove('open');
  renderAll();showToast('레퍼런스 전체 삭제 완료 · 비주얼 보관함은 유지','success');
}

// ─── Media Binding (Lazy Loaded) ───
function bindRemoteCardMedia(el,it,placeholder='',priority=false){
  if(it.src && !it.driveFileId){
    if(priority){
      el.classList.add('media-loading');
      el.onerror = () => handleUnrecoverableMediaError(el);
      el.onload = () => setMediaLoaded(el);
      el.src = it.src;
    }else{
      el.dataset.lazySrc = it.src;
      srcLazyObserver.observe(el);
    }
    return;
  }

  if(it.driveFileId){
    if((it.mimeType||'').startsWith('video/')){
      el.removeAttribute('src');
      el.preload='none';
      el.style.background='var(--s3)';
      return;
    }

    if((it.mimeType||'').startsWith('image/') || it.type==='image' || !it.mimeType){
      el.dataset.driveId = it.driveFileId;
      el.dataset.mimeType = it.mimeType || '';
      el.dataset.driveThumb = it.thumbnailLink || '';
      if(priority) loadDriveImageElement(el, true);
      else driveImageObserver.observe(el);
      return;
    }
  }

  if(placeholder) el.src=placeholder;
  else handleUnrecoverableMediaError(el);
}

function bindCardMedia(el,it,placeholder='',priority=false){
  if(!it){ if(placeholder) el.src=placeholder; return; }
  if(it.previewSrc){ el.src=it.previewSrc; setMediaLoaded(el); return; }
  if(it.src && String(it.src).startsWith('blob:')){ el.src=it.src; setMediaLoaded(el); return; }

  if(it.localBlobKey){
    el.classList.add('media-loading');
    getLocalBlobObjectURL(it.localBlobKey)
      .then(url=>{ if(url){ el.src=url; setMediaLoaded(el); } else bindRemoteCardMedia(el,it,placeholder,priority); })
      .catch(()=>bindRemoteCardMedia(el,it,placeholder,priority));
    return;
  }

  bindRemoteCardMedia(el,it,placeholder,priority);
}

function bindDriveMedia(el,it,placeholder=''){
  if(!it){ if(placeholder) el.src=placeholder; return; }
  if(it.previewSrc){ el.src=it.previewSrc; return; }
  if(it.src && String(it.src).startsWith('blob:')){ el.src=it.src; return; }
  if(it.localBlobKey){
    getLocalBlobObjectURL(it.localBlobKey)
      .then(url=>{ if(url) el.src=url; else bindDriveMediaRemote(el,it,placeholder); })
      .catch(()=>bindDriveMediaRemote(el,it,placeholder));
    return;
  }
  bindDriveMediaRemote(el,it,placeholder);
}

function bindDriveMediaRemote(el,it,placeholder=''){
  if(it.driveFileId){
    el.classList.add('media-loading');
    getDriveObjectURL(it.driveFileId,it.mimeType,true)
      .then(u=>{
        if(!u){ handleUnrecoverableMediaError(el); return; }
        el.onerror=()=>handleUnrecoverableMediaError(el);
        el.onload=()=>setMediaLoaded(el);
        el.src=u;
      })
      .catch(e=>{
        console.error(e);
        if(isMissingDriveFileError(e)) handleUnrecoverableMediaError(el);
        else if(placeholder) el.src=placeholder;
        else setMediaLoadError(el);
      })
      .finally(()=>el.classList.remove('media-loading'));
  } else if(it.src){
    el.onerror=()=>handleUnrecoverableMediaError(el);
    el.onload=()=>setMediaLoaded(el);
    el.src=it.src;
  } else if(placeholder) el.src=placeholder;
  else handleUnrecoverableMediaError(el);
}

// ─── 비주얼 보관함 (AI 분류/태그 설정과 분리) ───
function visualFilenameMatch(name=''){return /^(?:pur|rf)(?:[.\s_-]|$)/i.test(String(name||''));}

function normalizeVisualItem(raw={}){
  const item=normalizeItem({...raw,collectionKind:'references',facets:{},catIds:[]});
  item.collectionKind='visual';
  item.facets={};
  item.catIds=[];
  item.detailPage=null;
  item.videoAnalysis=null;
  item.originReferenceId=String(raw.originReferenceId||'');
  return item;
}

function makeVisualItem(file){
  const item=fileToItem(file,{collectionKind:'visual',sourceType:'visual_inbox'});
  item.facets={};
  item.catIds=[];
  return item;
}

function visualPersistableItems(){
  return visualItems.map(item=>{
    const v={...item,collectionKind:'visual',facets:{},catIds:[]};
    delete v._file;delete v.previewSrc;delete v._uploading;
    if(typeof v.src==='string'&&v.src.startsWith('blob:'))v.src='';
    return v;
  });
}
function normalizeVisualFolders(raw){
  if(!Array.isArray(raw))return [];
  const seen=new Set();
  return raw.filter(f=>f&&typeof f==='object').map(f=>({
    id:String(f.id||'').trim(),name:String(f.name||'').trim().slice(0,48),
    createdAt:Number(f.createdAt)||Date.now()
  })).filter(f=>{
    if(!f.id||!f.name||seen.has(f.id))return false;
    seen.add(f.id);return true;
  });
}
function normalizeVisualAssignments(raw,folders){
  const valid=new Set(folders.map(folder=>folder.id)),out={};
  if(raw&&typeof raw==='object'&&!Array.isArray(raw)){
    for(const [key,value] of Object.entries(raw)){
      if(/^(?:visual|reference):/.test(key)&&valid.has(value))out[key]=value;
    }
  }
  return out;
}
function visualPersistableState(){
  return {
    version:3,
    items:visualPersistableItems(),
    folders:visualFolders.map(folder=>({...folder})),
    assignments:normalizeVisualAssignments(visualFolderAssignments,visualFolders)
  };
}
function visualEntryKey(source,id){return source+':'+id;}
function allVisualEntries(){
  // 비주얼 보관함은 사용자가 선택해 추가한 자료만 표시합니다.
  return visualItems.map(item=>({source:'visual',item,key:visualEntryKey('visual',item.id)}));
}
function makeReferenceVisualCopy(ref){
  return normalizeVisualItem({...ref,id:uid('v'),originReferenceId:ref.id,
    collectionKind:'visual',sourceType:'visual_copy',facets:{},catIds:[],detailPage:null,
    videoAnalysis:null,ts:Date.now()});
}
function migrateLegacyVisualAssignments(){
  let moved=0;
  for(const [key,folder] of Object.entries(visualFolderAssignments)){
    if(!key.startsWith('reference:'))continue;
    const ref=items.find(it=>it.id===key.slice(10));
    if(ref){
      let copy=visualItems.find(it=>it.originReferenceId===ref.id);
      if(!copy){copy=makeReferenceVisualCopy(ref);visualItems.push(copy);}
      visualFolderAssignments[visualEntryKey('visual',copy.id)]=folder;
    }
    delete visualFolderAssignments[key];
    moved++;
  }
  return moved;
}
function activeMediaIds(){
  const ids=new Set();
  [...items,...visualItems].forEach(it=>collectDriveIdsFromItem(it).forEach(id=>ids.add(id)));
  return ids;
}
function orphanMediaIds(deletedIds){
  const used=activeMediaIds();
  return [...new Set(deletedIds.filter(Boolean))].filter(id=>!used.has(id));
}
function shareOriginalMediaInVisual(){
  visualItems.forEach(v=>{
    const original=items.find(it=>it.id===v.originReferenceId);
    if(!original)return;
    if(!v.driveFileId&&original.driveFileId){
      v.driveFileId=original.driveFileId;
      v.mimeType=original.mimeType||v.mimeType;
      v.thumbnailLink=original.thumbnailLink||v.thumbnailLink;
    }
    if(v.type==='carousel'&&original.type==='carousel'){
      (v.carousel||[]).forEach((slide,i)=>{
        const source=original.carousel?.[i];
        if(source?.driveFileId&&!slide.driveFileId){
          slide.driveFileId=source.driveFileId;
          slide.mimeType=source.mimeType||slide.mimeType;
          slide.thumbnailLink=source.thumbnailLink||slide.thumbnailLink;
        }
      });
    }
  });
}
async function copyReferenceToVisual(id,options={}){
  if(driveSaveBusy||copyDriveLoading||aiSyncBusy)return showToast('Drive 작업이 끝난 후 추가해 주세요.','error');
  const ref=items.find(it=>it.id===id);
  if(!ref)return showToast('선택한 레퍼런스를 찾을 수 없습니다.','error');
  const existing=visualItems.find(it=>it.originReferenceId===ref.id);
  if(existing){
    showToast('이미 비주얼 보관함에 추가된 자료입니다.','success');
    if(options.navigate)setCollectionPage('visuals');
    return existing;
  }
  const copy=makeReferenceVisualCopy(ref);visualItems.push(copy);
  if(!(await saveData())){visualItems=visualItems.filter(it=>it.id!==copy.id);return null;}
  renderAll();
  showToast('비주얼 보관함에 추가했습니다 · 레퍼런스 원본은 유지','success');
  if(options.navigate)setCollectionPage('visuals');
  return copy;
}
async function copySelectedReferencesToVisual(ids){
  if(driveSaveBusy||copyDriveLoading||aiSyncBusy)return showToast('Drive 작업 후 추가해 주세요.','error');
  const made=[];
  ids.forEach(id=>{
    const ref=items.find(it=>it.id===id);
    if(ref&&!visualItems.some(v=>v.originReferenceId===id)){
      const copy=makeReferenceVisualCopy(ref);visualItems.push(copy);made.push(copy);
    }
  });
  if(!made.length)return showToast('선택 항목은 이미 비주얼 보관함에 있습니다.','success');
  if(!(await saveData())){
    const addedIds=new Set(made.map(it=>it.id));visualItems=visualItems.filter(it=>!addedIds.has(it.id));return;
  }
  bulkSelectedIds.clear();renderAll();
  showToast('선택한 '+made.length+'개를 비주얼 보관함에 추가했습니다 · 원본 유지','success');
}
function visualEntryFolder(key){return visualFolderAssignments[key]||'';}
function visualEntryFromKey(key){return allVisualEntries().find(e=>e.key===key)||null;}
function commitVisualFolders(action,successMessage){
  const prevFolders=visualFolders.map(f=>({...f}));
  const prevAssignments={...visualFolderAssignments};
  const prevActive=visualActiveFolderId;
  try{
    action();
    saveLocal();setManualDrivePending(true);
    renderVisualGallery();
    if(successMessage)showToast(successMessage+' · Drive 저장 필요','success');
    return true;
  }catch(e){
    visualFolders=prevFolders;visualFolderAssignments=prevAssignments;visualActiveFolderId=prevActive;
    console.error(e);showToast('폴더 저장에 실패했습니다. 브라우저 저장 공간을 확인하세요.','error');
    return false;
  }
}
function createVisualFolder(){
  const raw=window.prompt('새 폴더 이름을 입력하세요. (최대 48자)','');
  if(raw===null)return;
  const name=raw.trim().slice(0,48);
  if(!name){showToast('폴더 이름을 입력하세요.','error');return;}
  if(visualFolders.some(folder=>folder.name.toLocaleLowerCase()===name.toLocaleLowerCase())){showToast('같은 이름의 폴더가 있습니다.','error');return;}
  commitVisualFolders(()=>{const id=uid('vf');visualFolders.push({id,name,createdAt:Date.now()});visualActiveFolderId=id;},'폴더 생성 완료');
}
function renameVisualFolder(id){
  const folder=visualFolders.find(f=>f.id===id);if(!folder)return;
  const raw=window.prompt('폴더 이름 변경',folder.name);if(raw===null)return;
  const name=raw.trim().slice(0,48);if(!name)return showToast('폴더 이름을 입력하세요.','error');
  if(visualFolders.some(f=>f.id!==id&&f.name.toLocaleLowerCase()===name.toLocaleLowerCase()))return showToast('같은 이름의 폴더가 있습니다.','error');
  commitVisualFolders(()=>{folder.name=name;},'폴더 이름 변경 완료');
}
function deleteVisualFolder(id){
  const folder=visualFolders.find(f=>f.id===id);if(!folder)return;
  const used=Object.values(visualFolderAssignments).filter(v=>v===id).length;
  if(!window.confirm('「'+folder.name+'」 폴더를 삭제할까요?\\n보관 중인 '+used+'개 자료는 삭제되지 않고 미분류로 이동합니다.'))return;
  commitVisualFolders(()=>{
    visualFolders=visualFolders.filter(f=>f.id!==id);
    for(const [key,value] of Object.entries(visualFolderAssignments))if(value===id)delete visualFolderAssignments[key];
    if(visualActiveFolderId===id)visualActiveFolderId='all';
  },'폴더 삭제 완료 · 자료 유지');
}
function setVisualFolder(id){
  if(id!=='all'&&id!=='unfiled'&&!visualFolders.some(f=>f.id===id))id='all';
  visualActiveFolderId=id;
  renderVisualGallery();
}
function setVisualFoldersForKeys(keys,folderId){
  if(folderId && !visualFolders.some(f=>f.id===folderId))return showToast('선택한 폴더를 찾을 수 없습니다.','error');
  const valid=new Set(allVisualEntries().map(e=>e.key));
  const selected=[...new Set(keys)].filter(key=>valid.has(key));
  if(!selected.length)return;
  const before={...visualFolderAssignments};
  for(const key of selected){if(folderId)visualFolderAssignments[key]=folderId;else delete visualFolderAssignments[key];}
  try{saveLocal();setManualDrivePending(true);}
  catch(error){visualFolderAssignments=before;console.error(error);return showToast('폴더 이동을 저장하지 못했습니다.','error');}
  visualSelectedKeys.clear();
  renderVisualGallery();
  showToast(selected.length+'개 자료를 '+(visualFolders.find(f=>f.id===folderId)?.name||'미분류')+'로 정리했습니다.','success');
}
function toggleVisualSelection(key,checked){
  checked?visualSelectedKeys.add(key):visualSelectedKeys.delete(key);
  renderVisualBulkToolbar();
}
function renderVisualFolderList(entries){
  const root=$('visual-folder-list');if(!root)return;
  root.replaceChildren();
  const make=(id,name,count,folder)=>{
    const row=document.createElement('div');
    row.className='visual-folder-row'+(visualActiveFolderId===id?' active':'');
    const b=document.createElement('button');b.type='button';b.className='visual-folder-button';
    b.textContent=(id==='all'?'▦  ':id==='unfiled'?'◇  ':'▤  ')+name;
    b.setAttribute('aria-pressed',String(visualActiveFolderId===id));b.onclick=()=>setVisualFolder(id);
    const counter=document.createElement('small');counter.textContent=String(count);b.appendChild(counter);
    row.appendChild(b);
    if(folder){
      const rename=document.createElement('button');rename.type='button';rename.className='visual-folder-action';rename.textContent='✎';rename.title='폴더 이름 변경';rename.setAttribute('aria-label',name+' 이름 변경');rename.onclick=()=>renameVisualFolder(id);
      const del=document.createElement('button');del.type='button';del.className='visual-folder-action';del.textContent='×';del.title='폴더 삭제 (자료는 유지)';del.setAttribute('aria-label',name+' 폴더 삭제');del.onclick=()=>deleteVisualFolder(id);
      row.append(rename,del);
    }
    row.ondragover=event=>{if(Array.from(event.dataTransfer?.types||[]).includes('application/x-mjref-visual-key')){event.preventDefault();row.classList.add('drag-over');}};
    row.ondragleave=()=>row.classList.remove('drag-over');
    row.ondrop=event=>{
      event.preventDefault();row.classList.remove('drag-over');
      const key=event.dataTransfer?.getData('application/x-mjref-visual-key')||'';
      if(key)setVisualFoldersForKeys([key],id==='all'||id==='unfiled'?'':id);
    };
    root.appendChild(row);
  };
  make('all','전체 비주얼',entries.length);
  make('unfiled','미분류',entries.filter(e=>!visualEntryFolder(e.key)).length);
  for(const folder of visualFolders){
    make(folder.id,folder.name,entries.filter(e=>visualEntryFolder(e.key)===folder.id).length,folder);
  }
}
function filteredVisualEntries(){
  const q=($('visual-search')?.value||'').trim().toLocaleLowerCase();
  return allVisualEntries().filter(e=>{
    if(visualActiveFolderId==='unfiled' && visualEntryFolder(e.key))return false;
    if(visualActiveFolderId!=='all'&&visualActiveFolderId!=='unfiled'&&visualEntryFolder(e.key)!==visualActiveFolderId)return false;
    return !q||[e.item.title,e.item.fileName,e.item.notes,e.item.brand,e.item.sourceUrl].join(' ').toLocaleLowerCase().includes(q);
  }).sort((a,b)=>(b.item.ts||0)-(a.item.ts||0));
}
function renderVisualBulkToolbar(){
  const root=$('visual-bulk-toolbar');if(!root)return;
  root.replaceChildren();
  const visible=filteredVisualEntries();
  const count=document.createElement('strong');
  count.textContent=visualSelectedKeys.size?visualSelectedKeys.size+'개 선택':'여러 개를 선택해 폴더에 정리';
  root.appendChild(count);
  const selectAll=document.createElement('button');selectAll.type='button';selectAll.className='tb-btn';
  selectAll.textContent='현재 목록 전체 선택';
  selectAll.onclick=()=>{visible.forEach(e=>visualSelectedKeys.add(e.key));renderVisualGallery();};root.appendChild(selectAll);
  if(visualSelectedKeys.size){
    const clear=document.createElement('button');clear.type='button';clear.className='tb-btn';clear.textContent='선택 해제';
    clear.onclick=()=>{visualSelectedKeys.clear();renderVisualGallery();};root.appendChild(clear);
  }
  const select=document.createElement('select');select.className='visual-bulk-select';select.setAttribute('aria-label','이동할 폴더');
  select.add(new Option('미분류로 이동',''));
  for(const folder of visualFolders)select.add(new Option(folder.name,folder.id));
  root.appendChild(select);
  const move=document.createElement('button');move.type='button';move.className='tb-btn primary';move.textContent='선택 항목 이동';
  move.disabled=!visualSelectedKeys.size;
  move.onclick=()=>setVisualFoldersForKeys([...visualSelectedKeys],select.value);
  root.appendChild(move);
}
function observeVisualMedia(el,media){
  if(!media)return;
  if(!visualMediaObserver){
    visualMediaObserver=new IntersectionObserver((entries,observer)=>{
      for(const entry of entries){
        if(entry.isIntersecting){
          observer.unobserve(entry.target);
          const ref=visualMediaLookup.get(entry.target);
          if(ref)bindCardMedia(entry.target,ref);
          visualMediaLookup.delete(entry.target);
        }
      }
    },{rootMargin:'400px',threshold:0.01});
  }
  visualMediaLookup.set(el,media);
  visualMediaObserver.observe(el);
}


async function ensureVisualAssetFolder(){
  if(visualAssetFolderId)return visualAssetFolderId;
  const root=await ensureDriveFolder();
  let folder=await findDriveFile(VISUAL_ASSET_FOLDER,'application/vnd.google-apps.folder',root);
  if(!folder){
    folder=await (await driveFetch('https://www.googleapis.com/drive/v3/files?fields=id,name',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({name:VISUAL_ASSET_FOLDER,mimeType:'application/vnd.google-apps.folder',parents:[root]})
    })).json();
  }
  visualAssetFolderId=folder.id;
  return visualAssetFolderId;
}

async function uploadVisualIndexToDrive(){
  const folder=await ensureDriveFolder();
  if(!visualDataFileId){
    const existing=await findDriveFile(VISUAL_DATA_FILE,'application/json',folder);
    visualDataFileId=existing?.id||null;
  }
  const serialized=JSON.stringify(visualPersistableState(),null,2);
  const blob=new Blob([serialized],{type:'application/json'});
  if(visualDataFileId){
    await driveFetch('https://www.googleapis.com/upload/drive/v3/files/'+encodeURIComponent(visualDataFileId)+'?uploadType=media',
      {method:'PATCH',headers:{'Content-Type':'application/json'},body:blob});
  }else{
    const uploaded=await uploadBlobToDrive(blob,VISUAL_DATA_FILE,'application/json',folder);
    visualDataFileId=uploaded.id;
  }
  const check=await (await driveFetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(visualDataFileId)+'?alt=media',{cache:'no-store'})).text();
  if(check!==serialized)throw new Error('비주얼 보관함 Drive 저장 내용을 재확인하지 못했습니다.');
}

async function loadVisualIndexFromDrive(){
  const folder=await ensureDriveFolder();
  const file=await findDriveFile(VISUAL_DATA_FILE,'application/json',folder);
  visualDataFileId=file?.id||null;
  if(!file)return visualItems.length>0||visualFolders.length>0;
  const data=await (await driveFetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(file.id)+'?alt=media')).json();
  if(!Array.isArray(data.items))throw new Error('비주얼 보관함 데이터 형식이 올바르지 않습니다.');
  visualItems=data.items.map(normalizeVisualItem);
  visualFolders=normalizeVisualFolders(data.folders);
  visualFolderAssignments=normalizeVisualAssignments(data.assignments,visualFolders);
  if(visualActiveFolderId!=='all'&&visualActiveFolderId!=='unfiled'&&!visualFolders.some(f=>f.id===visualActiveFolderId))visualActiveFolderId='all';
  visualSelectedKeys.clear();
  return false;
}

async function addVisualFiles(files,sourceType='visual_upload',navigate=true){
  const accepted=[...(files||[])].filter(f=>/^(?:image|video)\//i.test(f.type||''));
  if(!accepted.length){showToast('이미지 또는 영상만 추가할 수 있습니다.','error');return false;}
  const previous=visualItems.slice();
  const assignmentsBefore={...visualFolderAssignments};
  accepted.forEach(f=>{const item=makeVisualItem(f);item.sourceType=sourceType;visualItems.push(item);if(visualFolders.some(folder=>folder.id===visualActiveFolderId))visualFolderAssignments[visualEntryKey('visual',item.id)]=visualActiveFolderId;});
  if(!(await saveData())){visualItems=previous;visualFolderAssignments=assignmentsBefore;return false;}
  renderAll();
  if(navigate)setCollectionPage('visuals');
  showToast(`비주얼 ${accepted.length}개 저장 · Drive는 수동 저장`,'success');
  return true;
}

async function handleVisualFileInput(event){
  const files=[...(event.target?.files||[])];
  if(event.target)event.target.value='';
  if(files.length)await addVisualFiles(files,'visual_upload',true);
}

function onVisualDragOver(event){event.preventDefault();if(event.dataTransfer)event.dataTransfer.dropEffect='copy';$('visual-drop')?.classList.add('dragover');}

function onVisualDragLeave(event){if(!event.currentTarget.contains(event.relatedTarget))$('visual-drop')?.classList.remove('dragover');}

async function onVisualDrop(event){
  event.preventDefault();event.stopPropagation();$('visual-drop')?.classList.remove('dragover');
  await addVisualFiles([...(event.dataTransfer?.files||[])],'visual_drop',false);
}

function renderVisualGallery(){
  const gallery=$('visual-gallery');if(!gallery)return;
  const entries=allVisualEntries();
  if($('visual-total'))$('visual-total').textContent=entries.length+'개 보관 · 직접 추가한 자료만 표시';
  if($('nav-visual-count'))$('nav-visual-count').textContent=String(entries.length);
  if(collectionPage!=='visuals')return;
  renderVisualFolderList(entries);
  renderVisualBulkToolbar();
  const job=++visualRenderJob;
  gallery.replaceChildren();
  const filtered=filteredVisualEntries();
  const shown=$('visual-visible-count');if(shown)shown.textContent=filtered.length+'개 표시';
  if(!filtered.length){
    const empty=document.createElement('p');empty.className='visual-empty';
    empty.textContent=($('visual-search')?.value||'').trim()?'검색 결과가 없습니다.':'이 폴더에 담긴 비주얼이 없습니다. 자료를 업로드하거나 다른 폴더에서 이동해 주세요.';
    gallery.appendChild(empty);return;
  }
  let cursor=0;
  const paint=()=>{
    if(job!==visualRenderJob||collectionPage!=='visuals')return;
    const frag=document.createDocumentFragment();
    for(let end=Math.min(cursor+28,filtered.length);cursor<end;cursor++){
      const entry=filtered[cursor],item=entry.item;
      const card=document.createElement('article');card.className='visual-card';
      card.draggable=true;card.dataset.visualKey=entry.key;
      card.ondragstart=event=>{event.dataTransfer.setData('application/x-mjref-visual-key',entry.key);event.dataTransfer.effectAllowed='move';};
      const pick=document.createElement('input');pick.type='checkbox';pick.className='visual-card-select';
      pick.checked=visualSelectedKeys.has(entry.key);pick.title='폴더 정리용 선택';
      pick.setAttribute('aria-label',(item.title||'비주얼')+' 선택');
      pick.onchange=()=>toggleVisualSelection(entry.key,pick.checked);
      const open=document.createElement('button');open.type='button';open.className='visual-card-open';
      open.title=item.title||'비주얼 보기';open.onclick=()=>openVisualDetail(item.id,entry.source);
      const mediaRef=item.type==='carousel'?(item.carousel||[]).find(ref=>hasMediaReference(ref)):item;
      if(item.type==='link'&&!isDirectMediaUrl(item.src||item.sourceUrl)){
        const placeholder=document.createElement('div');placeholder.className='visual-media-placeholder';placeholder.textContent='LINK';open.appendChild(placeholder);
      }else if(mediaRef){
        const video=(item.type==='video')||/^video\//i.test(mediaRef.mimeType||'');
        const preview=document.createElement(video?'video':'img');
        preview.className='visual-card-media';
        if(video){preview.muted=true;preview.playsInline=true;preview.preload='none';}
        else{preview.alt=item.title||'비주얼 레퍼런스';preview.loading='lazy';}
        open.appendChild(preview);observeVisualMedia(preview,mediaRef);
      }
      if(item.type==='carousel'){
        const indicator=document.createElement('span');indicator.className='visual-card-slides';
        indicator.textContent=(item.carousel||[]).length+'장';open.appendChild(indicator);
      }
      const title=document.createElement('span');title.className='visual-card-title';
      title.textContent=item.title||item.fileName||'제목 없음';open.appendChild(title);
      const origin=document.createElement('span');origin.className='visual-card-origin';
      origin.textContent=item.originReferenceId?'레퍼런스에서 추가':'비주얼 보관';
      const folderName=visualFolders.find(folder=>folder.id===visualEntryFolder(entry.key))?.name;
      if(folderName)origin.textContent+=' · '+folderName;
      open.appendChild(origin);
      card.append(pick,open);frag.appendChild(card);
    }
    gallery.appendChild(frag);
    if(cursor<filtered.length)requestAnimationFrame(paint);
  };
  paint();
}


function renderVisualDetailMedia(item,index=0){
  const root=$('visual-detail-media');root.replaceChildren();
  const media=item.type==='carousel'?(item.carousel||[]):[item];
  if(!media.length)return;
  const safe=Math.max(0,Math.min(media.length-1,index));
  const selected=media[safe];
  if(item.type==='link'&&!isDirectMediaUrl(item.src||item.sourceUrl)){
    const link=document.createElement('a');link.textContent='원본 웹사이트 열기 ↗';
    link.href=item.sourceUrl||item.src||'#';link.target='_blank';link.rel='noopener noreferrer';
    root.append(link);return;
  }
  const video=item.type==='video'||/^video\//i.test(selected.mimeType||'');
  const el=document.createElement(video?'video':'img');
  if(video){el.controls=true;el.preload='metadata';}else el.alt=item.title||'비주얼 이미지';
  root.append(el);bindDriveMedia(el,selected);
  if(media.length>1){
    const controls=document.createElement('div');controls.className='visual-detail-carousel-tools';
    const prev=document.createElement('button');prev.type='button';prev.textContent='이전';prev.onclick=()=>renderVisualDetailMedia(item,(safe+media.length-1)%media.length);
    const label=document.createElement('span');label.textContent=(safe+1)+' / '+media.length;
    const next=document.createElement('button');next.type='button';next.textContent='다음';next.onclick=()=>renderVisualDetailMedia(item,(safe+1)%media.length);
    controls.append(prev,label,next);root.append(controls);
  }
}
function openVisualDetail(id,source='visual'){
  const item=source==='reference'?referenceItems().find(it=>it.id===id):visualItems.find(it=>it.id===id);
  if(!item)return;
  visualSelectedId=id;visualSelectedSource=source;
  const fromReference=source==='reference';
  $('visual-edit-title').value=item.title||'';
  $('visual-edit-notes').value=item.notes||'';
  $('visual-edit-link').value=item.sourceUrl||'';
  for(const field of ['visual-edit-title','visual-edit-notes','visual-edit-link'])$(field).readOnly=fromReference;
  $('visual-source-note').textContent=item.originReferenceId?'레퍼런스에서 별도로 보관한 사본입니다. 두 공간의 삭제는 서로 영향을 주지 않습니다.':'비주얼 자료는 AI 분류 없이 보관되고 레퍼런스와 독립적으로 관리됩니다.';
  const folderSelect=$('visual-edit-folder');
  folderSelect.replaceChildren(new Option('미분류',''));
  for(const folder of visualFolders)folderSelect.add(new Option(folder.name,folder.id));
  folderSelect.value=visualEntryFolder(visualEntryKey(source,id));
  $('visual-detail-delete').hidden=fromReference;
  $('visual-detail-origin').textContent=items.some(it=>it.id===item.originReferenceId)?'원본 레퍼런스 열기':'레퍼런스로 복사';
  $('visual-detail-save').textContent=fromReference?'폴더 저장':'수정 저장';
  renderVisualDetailMedia(item);
  $('visual-dialog').showModal();
}
function closeVisualDetail(){
  if($('visual-dialog')?.open)$('visual-dialog').close();
  visualSelectedId=null;visualSelectedSource='visual';
}
async function saveVisualDetail(){
  const source=visualSelectedSource;
  const it=source==='reference'?referenceItems().find(x=>x.id===visualSelectedId):visualItems.find(x=>x.id===visualSelectedId);
  if(!it)return;
  const key=visualEntryKey(source,it.id);
  const prevAssignment=visualFolderAssignments[key]||'';
  const folderId=$('visual-edit-folder')?.value||'';
  if(folderId&&!visualFolders.some(f=>f.id===folderId))return showToast('선택한 폴더가 존재하지 않습니다.','error');
  const backup={title:it.title,notes:it.notes,sourceUrl:it.sourceUrl};
  if(source==='visual'){
    it.title=$('visual-edit-title').value.trim()||it.fileName||'비주얼';
    it.notes=$('visual-edit-notes').value;
    it.sourceUrl=$('visual-edit-link').value.trim();
  }
  if(folderId)visualFolderAssignments[key]=folderId;else delete visualFolderAssignments[key];
  if(!(await saveData())){
    Object.assign(it,backup);
    if(prevAssignment)visualFolderAssignments[key]=prevAssignment;else delete visualFolderAssignments[key];
    return;
  }
  closeVisualDetail();renderVisualGallery();
  showToast('비주얼 폴더 저장 완료 · Drive 저장은 별도','success');
}
function deleteVisualItem(){
  const it=visualItems.find(x=>x.id===visualSelectedId);if(!it)return;
  if(!confirm('이 자료를 비주얼 보관함에서 삭제할까요?\n원본 레퍼런스는 유지됩니다.'))return;
  const oldItems=visualItems.slice(),oldDeleted=getDeletedDriveIds(),oldFolders={...visualFolderAssignments};
  visualItems=visualItems.filter(x=>x.id!==it.id);
  delete visualFolderAssignments[visualEntryKey('visual',it.id)];
  rememberDeletedDriveIds(orphanMediaIds(collectDriveIdsFromItem(it)));
  try{saveLocal();setManualDrivePending(true);}
  catch(error){visualItems=oldItems;visualFolderAssignments=oldFolders;persistDeletedDriveIds(oldDeleted);showToast('삭제 저장에 실패했습니다.','error');return;}
  visualSelectedKeys.delete(visualEntryKey('visual',it.id));
  closeVisualDetail();renderVisualGallery();
  showToast('비주얼에서 삭제 완료 · 레퍼런스는 유지','success');
}
async function moveVisualToReferences(){
  const v=visualItems.find(it=>it.id===visualSelectedId);if(!v)return;
  const source=items.find(it=>it.id===v.originReferenceId);
  if(source){
    closeVisualDetail();setCollectionPage(isDetailPageItem(source)?'detailPages':'references');
    openDetail(source.id);return;
  }
  const copy=normalizeItem({...v,id:uid(),collectionKind:'references',facets:{},catIds:[],detailPage:null,
    videoAnalysis:null,ts:Date.now()});
  copy.collectionKind='references';
  items.push(copy);
  if(!(await saveData())){items=items.filter(it=>it.id!==copy.id);return;}
  v.originReferenceId=copy.id;
  try{saveLocal();setManualDrivePending(true);}catch(e){console.warn(e);}
  closeVisualDetail();renderAll();setCollectionPage('references');
  showToast('레퍼런스로 복사 완료 · 비주얼 사본은 유지','success');
}

// ─── UI & Rendering ───
function renderAll(){
  renderFacetFilters();
  renderCopies();
  renderVisualGallery();
  renderBoard();
  renderDetailPages();
  updateBulkToolbars();
  updateDriveUi();
  updateAiClassificationStats();
}
function debouncedRenderBoard(){ clearTimeout(renderTimer); renderTimer=setTimeout(renderBoard,120); }
function filteredItems(options={}){
  let q=($('search-input')?.value||'').toLowerCase().trim(); let arr=referenceItems();
  if(!options.ignoreArea&&activeAreaFilters.size)arr=arr.filter(it=>{
    const areas=itemContentAreas(it);
    return (activeAreaFilters.has(CONTENT_AREA_UNASSIGNED)&&areas.length===0) || areas.some(v=>activeAreaFilters.has(v));
  });
  if(currentFilter!=='all') arr=arr.filter(x=>x.type===currentFilter);
  if(currentCatFilter) arr=arr.filter(x=>x.catIds?.includes(currentCatFilter));
  if(q) arr=arr.filter(x=>[x.title,x.brand,x.caption,x.notes,x.hook,x.imageCopy,x.sourceUrl,Object.values(x.facets||{}).flat().join(' ')].join(' ').toLowerCase().includes(q));
  for(const [key,values] of Object.entries(facetFilters)){if(values.length)arr=arr.filter(x=>values.some(v=>(x.facets?.[key]||[]).includes(v)));}
  if(classificationFilter==='classified')arr=arr.filter(isClassified);
  if(classificationFilter==='unclassified')arr=arr.filter(x=>!isClassified(x));
  arr.sort((a,b)=>currentSort==='oldest'?a.ts-b.ts:currentSort==='title'?a.title.localeCompare(b.title,'ko'):b.ts-a.ts);
  return arr;
}

function renderCounts(){
  const set=(id,n)=>{const el=$(id); if(el) el.textContent=n;};
  const refs=referenceItems();
  set('cnt-all',refs.length); set('cnt-image',refs.filter(i=>i.type==='image').length); set('cnt-video',refs.filter(i=>i.type==='video').length); set('cnt-carousel',refs.filter(i=>i.type==='carousel').length); set('cnt-link',refs.filter(i=>i.type==='link').length);
}

function setFilter(f,btn){ currentFilter=f; currentCatFilter=null; document.querySelectorAll('.sb-btn[data-filter]').forEach(b=>b.classList.remove('active')); btn?.classList.add('active'); renderBoard(); }
function setSort(s,btn){ currentSort=s; document.querySelectorAll('.sb-btn[data-sort]').forEach(b=>b.classList.remove('active')); btn?.classList.add('active'); renderBoard(); }
function setView(v){ currentView=v; $('grid-btn')?.classList.toggle('active',v==='grid'); $('list-btn')?.classList.toggle('active',v==='list'); renderBoard(); }
function switchTab(tab){ $('board-wrap').style.display='block'; }

function toggleMobileSidebar(){ $('sidebar')?.classList.add('mobile-open'); $('sidebar-overlay')?.classList.add('open'); }
function closeMobileSidebar(){ $('sidebar')?.classList.remove('mobile-open'); $('sidebar-overlay')?.classList.remove('open'); }

function dropZoneNode(){ 
  const div=document.createElement('div'); div.id='drop-zone'; div.tabIndex=0; 
  div.ondragover=onDragOver; div.ondragleave=onDragLeave; div.ondrop=onDrop; div.onclick=dzClick; div.onpaste=onDzPaste; 
  div.innerHTML='<div class="dz-icon">＋</div>이미지 · 영상을 드래그하거나<br><span style="color:var(--accent)">클릭해서 파일 선택</span><br><span style="font-size:11px;color:var(--t3)">이미지 여러 장 → 캐러셀 1개로 등록</span><br><span style="font-size:11px;color:var(--t4)">Ctrl+V 로 이미지 또는 URL 붙여넣기 가능</span><br><button id="paste-btn" onclick="tryClipboardPaste(event)" style="margin-top:8px;background:rgba(10,132,255,0.15);border:1px solid rgba(10,132,255,0.35);color:var(--accent);font-family:var(--fn);font-size:11px;font-weight:500;padding:5px 14px;border-radius:8px;cursor:pointer;transition:all .15s;" onmouseover="this.style.background=\'rgba(10,132,255,0.25)\'" onmouseout="this.style.background=\'rgba(10,132,255,0.15)\'">클립보드에서 붙여넣기</button>'; 
  return div; 
}

function showQuickAddResult(count, unit='개'){
  const button=$('paste-read-btn');
  if(!button)return;
  clearTimeout(showQuickAddResult.resetTimer);
  button.textContent=`✓ ${count}${unit} 추가됨`;
  showQuickAddResult.resetTimer=setTimeout(()=>{button.textContent='붙여넣기';},1800);
}

function pasteBarNode(){
  const div=document.createElement('div'); div.id='paste-bar'; div.className='paste-bar';
  div.innerHTML=`<div><strong>빠른 추가</strong></div><div class="paste-actions"><button type="button" id="paste-read-btn">붙여넣기</button><button type="button" id="paste-upload-btn">파일 선택</button></div>`;
  div.ondragover=onDragOver; div.ondragleave=onDragLeave; div.ondrop=onDrop;
  div.querySelector('#paste-read-btn').onclick=readClipboardNow;
  div.querySelector('#paste-read-btn').setAttribute('aria-live','polite');
  div.querySelector('#paste-upload-btn').onclick=()=>$('file-input')?.click();
  return div;
}

// ─── Inline Title Edit ───
function startInlineTitleEdit(id, titleEl){
  const it=items.find(i=>i.id===id); if(!it) return;
  const wrap=titleEl.parentElement;
  const editBtn=wrap?.querySelector('.card-title-edit-btn');
  if(editBtn) editBtn.style.display='none';
  const input=document.createElement('input');
  input.className='card-title-input';
  input.value=it.title;
  titleEl.replaceWith(input);
  input.focus(); input.select();
  let saved=false;
  const restore=(newTitle)=>{
    const newEl=document.createElement('div'); newEl.className='card-title'; newEl.textContent=newTitle||it.title;
    input.replaceWith(newEl);
    if(editBtn){ editBtn.style.display=''; editBtn.onclick=(e)=>{e.stopPropagation();startInlineTitleEdit(id,newEl);}; }
    if(selectedId===id && $('detail-edit-title')) $('detail-edit-title').value=newEl.textContent;
  };
  const save=()=>{
    if(saved) return; saved=true;
    const newTitle=input.value.trim()||'제목없음';
    it.title=newTitle; inheritTitleFacets(it); if(!isEmptyClassification(it.facets))synchronizeTitleFacets(it); restore(newTitle); saveData(); renderBoard();
  };
  input.onkeydown=(e)=>{
    if(e.key==='Enter'){e.preventDefault();save();}
    if(e.key==='Escape'){saved=true; if(editBtn){editBtn.style.display='';editBtn.onclick=(e2)=>{e2.stopPropagation();startInlineTitleEdit(id,titleEl);};} input.replaceWith(titleEl);}
  };
  input.onblur=save;
  input.onclick=(e)=>e.stopPropagation();
}

// 상세페이지 간편 분류: 카드 1건 원클릭 / 현재 검색결과 다중 선택 후 일괄 이동.
const bulkSelectedIds=new Set();
function bulkSelectedCurrentPage(){
  const pages=collectionPage==='detailPages';
  return [...bulkSelectedIds].filter(id=>items.some(it=>it.id===id&&isDetailPageItem(it)===pages));
}
function toggleBulkSelection(id){
  if(bulkSelectedIds.has(id))bulkSelectedIds.delete(id);else bulkSelectedIds.add(id);
  document.querySelectorAll('.ref-card[data-item-id]').forEach(card=>{
    if(card.dataset.itemId!==id)return;
    const selected=bulkSelectedIds.has(id);
    card.classList.toggle('bulk-selected',selected);
    const checkbox=card.querySelector('.card-bulk-check');if(checkbox)checkbox.checked=selected;
  });
  updateBulkToolbars();
}
function clearBulkSelection(){bulkSelectedIds.clear();renderBoard();renderDetailPages();updateBulkToolbars();}
function selectAllCurrentResults(){
  const visible=collectionPage==='detailPages'?getFilteredDetailPageItems():filteredItems();
  visible.forEach(it=>bulkSelectedIds.add(it.id));
  renderBoard();renderDetailPages();updateBulkToolbars();
}
function bulkMoveCollection(destination){
  const ids=bulkSelectedCurrentPage();
  if(!ids.length)return;
  if(driveSaveBusy||copyDriveLoading||aiSyncBusy){showToast('Drive 작업 후 다시 분류해 주세요.','error');return;}
  const previous=ids.map(id=>{const it=items.find(x=>x.id===id);return [it,it.collectionKind,it.detailPage];});
  for(const [it] of previous){it.collectionKind=destination==='detailPage'?'detailPage':'references';if(destination==='detailPage'&&!it.detailPage)it.detailPage=normalizeDetailPage({});}
  try{saveLocal();setManualDrivePending(true);}
  catch(e){previous.forEach(([it,kind,pdp])=>{it.collectionKind=kind;it.detailPage=pdp;});showToast('저장 실패 · 분류 변경을 되돌렸습니다.','error');return;}
  ids.forEach(id=>bulkSelectedIds.delete(id));
  closeDetail();renderAll();
  showToast(`${ids.length}개를 ${destination==='detailPage'?'상세페이지':'레퍼런스'} 모음으로 이동했습니다. · Drive 저장 필요`,'success');
}
function updateBulkToolbars(){
  const selected=bulkSelectedCurrentPage();
  for(const [id,active] of [['ref-bulk-toolbar',collectionPage==='references'],['pdp-bulk-toolbar',collectionPage==='detailPages']]){
    const root=$(id);if(!root)continue;
    root.hidden=!active; if(!active)continue;
    const toPdp=collectionPage==='references';
    root.replaceChildren();
    if (!toPdp) {
      const title=document.createElement('strong');
      title.textContent=selected.length?`${selected.length}개 선택됨`:'원하는 카드를 체크하면 한 번에 이동할 수 있어요';
      root.append(title);
    }
    const actions=document.createElement('div');actions.className='bulk-actions';root.append(actions);
    const create=(label,fn,primary=false,disabled=false)=>{const b=document.createElement('button');b.type='button';b.className='tb-btn'+(primary?' primary':'');b.textContent=label;b.disabled=disabled;b.onclick=fn;actions.append(b);};
    if(toPdp&&selected.length){
      const count=document.createElement('span');
      count.className='bulk-count';
      count.setAttribute('role','status');
      count.textContent=`${selected.length}개 선택`;
      actions.append(count);
      create('상세페이지로 이동',()=>bulkMoveCollection('detailPage'),true);
      create('비주얼로 추가',()=>copySelectedReferencesToVisual(selected.map(it=>it.id)));
      create('해제',clearBulkSelection);
    }else{
      create(toPdp?'전체 선택':'현재 검색결과 전체 선택',selectAllCurrentResults);
      if(!toPdp){
        create('선택 → 레퍼런스 모음',()=>bulkMoveCollection('references'),true,!selected.length);
        if(selected.length)create('선택 해제',clearBulkSelection);
      }
    }
  }
}
function moveCardQuick(id,destination){
  moveItemCollection(id,destination,{stayOnPage:true});
}

function cardNode(it,index=0){
  const isPriority = currentView==='list' ? index < 8 : index < PRIORITY_CARD_COUNT;
  const card=document.createElement('div');
  card.className='ref-card'+(it.id===selectedId?' selected':'')+(bulkSelectedIds.has(it.id)?' bulk-selected':'');
  card.dataset.itemId=String(it.id);
  card.onclick=()=>openDetail(it.id);
  const check=document.createElement('input');check.type='checkbox';check.className='card-bulk-check';check.checked=bulkSelectedIds.has(it.id);check.title='일괄 이동용 선택';check.setAttribute('aria-label',`${it.title} 선택`);
  check.onclick=(e)=>e.stopPropagation();
  check.onchange=(e)=>{e.stopPropagation();toggleBulkSelection(it.id);};
  card.append(check);
  const quick=document.createElement('button');quick.type='button';quick.className='card-quick-move';
  const detail=isDetailPageItem(it);
  quick.textContent=detail?'← 레퍼런스로':'→ 상세페이지로';
  quick.title=detail?'레퍼런스 모음으로 즉시 이동':'상세페이지 모음으로 즉시 이동';
  quick.setAttribute('aria-label',quick.title);
  quick.onclick=(e)=>{e.stopPropagation();moveCardQuick(it.id,detail?'references':'detailPage');};
  const actions=document.createElement('div');actions.className='card-quick-actions';
  actions.append(quick);
  if(!detail){
    const visual=document.createElement('button');visual.type='button';visual.className='card-quick-visual';
    const already=visualItems.some(v=>v.originReferenceId===it.id);
    visual.textContent=already?'✓ 비주얼':'→ 비주얼로';
    visual.title=already?'이미 비주얼 보관함에 있음':'비주얼 보관함에 독립 사본 추가';
    visual.setAttribute('aria-label',visual.title);
    visual.onclick=e=>{e.stopPropagation();copyReferenceToVisual(it.id);};
    actions.append(visual);
  }
  card.append(actions);
  const del=document.createElement('button'); del.className='card-delete'; del.textContent='×'; del.onclick=(e)=>{e.stopPropagation(); deleteItem(it.id);}; card.appendChild(del);
  if(isDownloadableItem(it)){
    const dl=document.createElement('button');
    dl.className='card-download'; dl.textContent='↓'; dl.title='다운로드';
    dl.onclick=(e)=>{e.stopPropagation(); downloadItemMedia(it.id);};
    card.appendChild(dl);
  }
  
  let media = null;
  if(it.type==='video'){
    media=document.createElement('video'); media.className='card-media'; media.muted=true; media.playsInline=true; media.preload='none'; markMediaElement(media,it.id,it.id); bindCardMedia(media,it,'',isPriority); 
    media.onmouseenter=async()=>{ if(!media.src && it.driveFileId){ try{ media.src=await getDriveObjectURL(it.driveFileId,it.mimeType); }catch(e){} } media.play().catch(()=>{}); }; 
    media.onmouseleave=()=>{media.pause(); if(media.currentTime) media.currentTime=0;};
  }else if(it.type==='carousel'){
    const firstSlide=it.carousel?.[0]||{}; media=document.createElement('img'); media.className='card-media'; markMediaElement(media,it.id,firstSlide.id||''); tuneCardImageElement(media,isPriority); bindCardMedia(media,firstSlide,'',isPriority); media.alt=it.title;
  }else if(it.type==='link'){
    // 링크 타입의 경우 썸네일 칸을 아예 생성하지 않음
  }else{
    media=document.createElement('img'); media.className='card-media'; markMediaElement(media,it.id,it.id); tuneCardImageElement(media,isPriority); bindCardMedia(media,it,'',isPriority); media.alt=it.title;
  }
  
  if(media) { card.appendChild(media); }

  const info=document.createElement('div'); info.className='card-info';
  const isPdp=isDetailPageItem(it);
  const tags=isPdp
    ? [it.detailPage?.productCategory,...(it.detailPage?.appeals||[]).slice(0,4)].filter(Boolean).map(v=>`<span class="card-cat-tag">${esc(v)}</span>`).join('')
    : PRIMARY_FACET_KEYS.flatMap(k=>(it.facets?.[k]||[]).slice(0,2).map(v=>`<span class="card-cat-tag">${esc(v)}</span>`)).slice(0,5).join('');
  info.innerHTML=`<div class="card-title-wrap"><div class="card-title">${esc(it.title)}</div><button class="card-title-edit-btn" title="제목 수정">✎</button></div><div class="card-cats">${tags}</div>${isPdp?'':socialMetricCardHTML(it)}<div class="card-date">${new Date(it.ts).toLocaleDateString('ko-KR')}</div>`;
  const titleEl=info.querySelector('.card-title');
  const editBtn=info.querySelector('.card-title-edit-btn');
  editBtn.onclick=(e)=>{ e.stopPropagation(); startInlineTitleEdit(it.id,titleEl); };
  card.appendChild(info);
  
  const badge=document.createElement('div'); badge.className='card-type-badge'; 
  badge.textContent=it.type==='video'?'VIDEO':it.type==='carousel'?`CAROUSEL · ${(it.carousel||[]).length}`:it.type==='link'?'LINK':'IMAGE'; 
  card.appendChild(badge);
  return card;
}

// 렌더링 최적화
function renderBoard(){
  const board=$('board'); if(!board) return;
  const job=++boardRenderJob;
  
  const arr=filteredItems();
  $('count-label') && ($('count-label').textContent=`${arr.length}개`);
  renderAreaSelector(); // 검색·파일 유형·상세 필터 변경 시 분야 수치도 같은 기준으로 즉시 갱신
  renderCounts();
  renderNavigatorChips();
  updateBulkToolbars();
  
  const frag = document.createDocumentFragment();
  if (!$('paste-bar')) $('board-wrap').prepend(pasteBarNode());
  
  if(referenceItems().length===0){ 
    frag.appendChild(dropZoneNode()); 
    board.innerHTML=''; 
    board.className=currentView+'-view'; 
    board.appendChild(frag); 
    return; 
  }
  if(arr.length===0){ 
    const empty = document.createElement('div');
    empty.id = 'empty-state';
    empty.innerHTML = '검색 결과가 없어요<br><span style="font-size:11px;color:var(--t4)">다른 검색어나 필터를 사용해보세요</span>';
    frag.appendChild(empty);
    board.innerHTML=''; 
    board.className=currentView+'-view'; 
    board.appendChild(frag);
    return; 
  }
  
  const chunkSize=currentView==='list'?40:20; 
  let idx=0;
  const end=Math.min(idx+chunkSize, arr.length);
  for(; idx<end; idx++) frag.appendChild(cardNode(arr[idx], idx));
  
  board.innerHTML='';
  board.className=currentView+'-view';
  board.appendChild(frag);
  
  function paintRemaining(){
    if(job!==boardRenderJob) return;
    if(idx>=arr.length) return;
    const subFrag=document.createDocumentFragment();
    const subEnd=Math.min(idx+chunkSize, arr.length);
    for(; idx<subEnd; idx++) subFrag.appendChild(cardNode(arr[idx], idx));
    board.appendChild(subFrag);
    if(idx<arr.length) requestAnimationFrame(paintRemaining);
  }
  if(idx<arr.length) requestAnimationFrame(paintRemaining);
}

// ─── Categories ───
function persistCollapsedGroups(){ localStorage.setItem('refboard_collapsed_groups', JSON.stringify([...collapsedGroups])); }
function getCategoryGroupId(c){ return c?.groupId || c?.parentId || c?.group || ''; }
function setCategoryGroupId(c, groupId){ c.groupId=groupId||''; delete c.parentId; delete c.group; }
function normalizeCategoryGroups(){
  const groupIds=new Set(groups.map(g=>g.id));
  categories=categories.map(c=>{
    const next={...c};
    let gid=next.groupId || next.parentId || next.group || '';
    if(gid && !groupIds.has(gid)){ const byName=groups.find(g=>g.name===gid || g.title===gid); gid=byName?byName.id:''; }
    next.groupId=gid||''; delete next.parentId; delete next.group;
    return next;
  });
}
function groupByCategories(){
  normalizeCategoryGroups();
  const map=new Map(); groups.forEach(g=>map.set(g.id,[]));
  const ungrouped=[];
  categories.forEach(c=>{ const gid=getCategoryGroupId(c); if(gid && map.has(gid)) map.get(gid).push(c); else ungrouped.push(c); });
  return {map,ungrouped};
}

// ─── 기본 대분류/소분류 태그 체계 (광고/콘텐츠/비주얼/UX/UI/카피) ───
const TAXONOMY_MIGRATION_KEY='refboard_taxonomy_migration_v1';
const DEFAULT_GROUPS=[
  {id:'g-ad',name:'광고',color:'#ff6b35'},
  {id:'g-content',name:'콘텐츠',color:'#00d4d4'},
  {id:'g-visual',name:'비주얼',color:'#7b5cfa'},
  {id:'g-ux',name:'UX',color:'#3bfa8a'},
  {id:'g-ui',name:'UI',color:'#3b9eff'},
  {id:'g-copy',name:'카피',color:'#ff3b8b'}
];
const DEFAULT_CATEGORIES=[
  // 광고
  {id:'c-ad-meta',name:'Meta 광고',groupId:'g-ad',color:'#ff6b35',legacy:['Meta 광고','메타광고']},
  {id:'c-ad-shopping',name:'쇼핑/검색광고',groupId:'g-ad',color:'#ff8b5c',legacy:['쇼핑광고','쇼핑/검색광고','네이버쇼핑/검색광고/기타']},
  {id:'c-ad-youtube',name:'유튜브 광고',groupId:'g-ad',color:'#ffaa3b',legacy:['YouTube 광고','유튜브광고']},
  {id:'c-ad-tiktok',name:'틱톡 광고',groupId:'g-ad',color:'#ff5555',legacy:['TikTok 광고','Tiktok 광고']},
  {id:'c-ad-promo',name:'할인/프로모션',groupId:'g-ad',color:'#ffd23b',legacy:['할인','할인소구','프로모션','기획전/프로모션','캠페인/프로모션']},
  // 콘텐츠
  {id:'c-ct-insta',name:'인스타/릴스',groupId:'g-content',color:'#00d4d4',legacy:['인스타그램','Reels/숏폼','릴스/숏폼영상','숏폼']},
  {id:'c-ct-youtube',name:'유튜브 콘텐츠',groupId:'g-content',color:'#3bd4c4',legacy:['YouTube 콘텐츠','유튜브콘텐츠']},
  {id:'c-ct-blog',name:'블로그/아티클',groupId:'g-content',color:'#3bfae0',legacy:['Blog/아티클','블로그/아티클']},
  {id:'c-ct-meme',name:'밈·유머',groupId:'g-content',color:'#8be8e8',legacy:['밈/유머코드','밈']},
  {id:'c-ct-review',name:'리뷰/UGC',groupId:'g-content',color:'#5cdada',legacy:['리뷰','리뷰/UGC','후기']},
  {id:'c-ct-collab',name:'협찬/바이럴',groupId:'g-content',color:'#20b8b8',legacy:['협찬','협찬/인플루언서','바이럴','바이럴/참여형','콜라보']},
  {id:'c-ct-season',name:'시즌/기념일',groupId:'g-content',color:'#00a0a0',legacy:['시즌','시즌/기념일']},
  // 비주얼
  {id:'c-vs-mood',name:'무드/레이아웃',groupId:'g-visual',color:'#7b5cfa',legacy:['비주얼','무드/비주얼','레이아웃']},
  {id:'c-vs-shoot',name:'촬영/연출',groupId:'g-visual',color:'#9b7cfa',legacy:['촬영/구도','촬영/연출','촬영연출','파인/일몰','소품/배경','상황/분위기','상황/무드']},
  {id:'c-vs-cut',name:'제품·라이프스타일컷',groupId:'g-visual',color:'#a88bfa',legacy:['제품컷','사용컷','라이프스타일컷','디테일컷']},
  {id:'c-vs-new',name:'신제품/패키지',groupId:'g-visual',color:'#6b4cd8',legacy:['신제품','신제품/패키지']},
  // UX
  {id:'c-ux-page',name:'랜딩/상세페이지',groupId:'g-ux',color:'#3bfa8a',legacy:['웹사이트 페이지','웹사이트 구조','랜딩페이지','랜딩 페이지','상세페이지','PDP/상세페이지']},
  {id:'c-ux-event',name:'이벤트/쿠폰',groupId:'g-ux',color:'#6bfa9b',legacy:['이벤트프로모션','이벤트 프로모션','이벤트 페이지','쿠폰']},
  {id:'c-ux-offline',name:'오프라인/공간',groupId:'g-ux',color:'#20d466',legacy:['팝업','팝업스토어','오프라인팝업','오프라인/공간','매장진열','부스/전시','포토존','VMD']},
  // UI
  {id:'c-ui-banner',name:'배너/팝업 UI',groupId:'g-ui',color:'#3b9eff',legacy:['쿠폰/혜택 UI']},
  {id:'c-ui-button',name:'버튼/CTA UI',groupId:'g-ui',color:'#6bb8ff',legacy:[]},
  // 카피
  {id:'c-cp-headline',name:'헤드라인/훅',groupId:'g-copy',color:'#ff3b8b',legacy:[]},
  {id:'c-cp-body',name:'바디카피',groupId:'g-copy',color:'#ff6ba8',legacy:['카피','카피/문구']},
  {id:'c-cp-cta',name:'CTA 문구',groupId:'g-copy',color:'#ff8bc0',legacy:[]},
  {id:'c-cp-hashtag',name:'해시태그',groupId:'g-copy',color:'#ffabd0',legacy:[]},
  {id:'c-cp-legal',name:'법적고지/공지문구',groupId:'g-copy',color:'#d81e6b',legacy:[]}
];
// 기존에 세분화되어 있던 카테고리를 새 대분류 체계로 1회 통합 마이그레이션.
// - groups/categories가 비어 있으면 기본 세트를 그대로 시드.
// - 기존 카테고리가 있으면: 새 그룹/카테고리를 추가하고, 옛 이름과 일치하는 카테고리는
//   해당 소분류로 아이템을 재배정한 뒤 옛 카테고리를 제거. 매칭되지 않는 커스텀 카테고리는 그대로 둠.
// - 한 번만 실행되도록 localStorage 플래그로 관리(이후 사용자가 기본 태그를 지워도 되살아나지 않음).
function ensureDefaultTaxonomy(){
  try{
    if(localStorage.getItem(TAXONOMY_MIGRATION_KEY)) return false;
    const existingGroupNames=new Set(groups.map(g=>normalizeCatPickerName(g.name||'')));
    DEFAULT_GROUPS.forEach(dg=>{
      if(groups.some(g=>g.id===dg.id)) return;
      if(existingGroupNames.has(normalizeCatPickerName(dg.name))) return;
      groups.push({id:dg.id,name:dg.name,color:dg.color});
    });
    const existingCatNames=new Set(categories.map(c=>normalizeCatPickerName(c.name||'')));
    DEFAULT_CATEGORIES.forEach(dc=>{
      if(categories.some(c=>c.id===dc.id)) return;
      if(existingCatNames.has(normalizeCatPickerName(dc.name))) return;
      categories.push({id:dc.id,name:dc.name,color:dc.color,groupId:dc.groupId});
    });
    const legacyMap=new Map();
    DEFAULT_CATEGORIES.forEach(dc=>{ (dc.legacy||[]).forEach(name=>legacyMap.set(normalizeCatPickerName(name),dc.id)); });
    const toRemove=new Set();
    categories.forEach(c=>{
      if(DEFAULT_CATEGORIES.some(dc=>dc.id===c.id)) return; // 방금 새로 만든 기본 카테고리는 건너뜀
      const targetId=legacyMap.get(normalizeCatPickerName(c.name||''));
      if(!targetId || targetId===c.id) return;
      items.forEach(it=>{
        if(!Array.isArray(it.catIds) || !it.catIds.includes(c.id)) return;
        const merged=new Set(it.catIds.map(id=>id===c.id?targetId:id));
        it.catIds=[...merged];
      });
      toRemove.add(c.id);
    });
    if(toRemove.size) categories=categories.filter(c=>!toRemove.has(c.id));
    normalizeCategoryGroups();
    localStorage.setItem(TAXONOMY_MIGRATION_KEY,'1');
    return true;
  }catch(e){ console.warn('태그 체계 마이그레이션 실패:', e); return false; }
}

// ─── Category / Group Inline Edit ───
function _buildInlineEditForm(name, color, onSave, onCancel){
  const form=document.createElement('div'); form.className='cat-edit-form inline-cat-edit-form';
  form.innerHTML=`<input class="ief-name" value="${esc(name)}" maxlength="24" placeholder="이름"><div class="color-swatch-row ief-colors">${CAT_COLORS.map(c=>`<span class="color-swatch${color===c?' selected':''}" style="background:${c}" data-color="${c}"></span>`).join('')}</div><div class="edit-actions"><button class="cedit-save">저장</button><button class="cedit-cancel">취소</button></div>`;
  let sel=color;
  form.querySelectorAll('.ief-colors .color-swatch').forEach(sw=>sw.onclick=()=>{ form.querySelectorAll('.ief-colors .color-swatch').forEach(s=>s.classList.remove('selected')); sw.classList.add('selected'); sel=sw.dataset.color; });
  form.querySelector('.cedit-save').onclick=()=>{ const n=form.querySelector('.ief-name').value.trim(); if(!n) return; onSave(n,sel); };
  form.querySelector('.cedit-cancel').onclick=()=>{ form.remove(); onCancel&&onCancel(); };
  form.querySelector('.ief-name').addEventListener('keydown',e=>{ if(e.key==='Enter'){form.querySelector('.cedit-save').click();} if(e.key==='Escape'){form.remove(); onCancel&&onCancel();} });
  return form;
}

function showGroupEditInline(gid, triggerEl){
  document.querySelectorAll('.inline-cat-edit-form').forEach(el=>el.remove());
  const g=groups.find(x=>x.id===gid); if(!g) return;
  const form=_buildInlineEditForm(g.name, g.color||CAT_COLORS[0], (n,col)=>{ g.name=n; g.color=col; form.remove(); saveData(); renderAll(); }, null);
  form.dataset.for=gid;
  triggerEl.closest('.group-header').insertAdjacentElement('afterend', form);
  form.querySelector('.ief-name').focus(); form.querySelector('.ief-name').select();
}

function showCatEditInline(cid, triggerEl){
  document.querySelectorAll('.inline-cat-edit-form').forEach(el=>el.remove());
  const c=categories.find(x=>x.id===cid); if(!c) return;
  const form=_buildInlineEditForm(c.name, c.color||CAT_COLORS[0], (n,col)=>{ c.name=n; c.color=col; form.remove(); saveData(); renderAll(); }, null);
  form.dataset.for=cid;
  triggerEl.closest('.cat-row').insertAdjacentElement('afterend', form);
  form.querySelector('.ief-name').focus(); form.querySelector('.ief-name').select();
}

function categoryRowNode(c){
  const row=document.createElement('div'); row.className='cat-row';
  const cnt=items.filter(i=>i.catIds?.includes(c.id)).length;
  row.innerHTML=`<button class="cat-filter-btn ${currentCatFilter===c.id?'active':''}"><span class="dot" style="background:${c.color}"></span><span class="cat-name">${esc(c.name)}</span><span class="cnt">${cnt}</span></button><button class="cat-rename-btn" title="이름·색상 수정">✎</button><button class="cat-edit-btn" title="소분류 삭제">×</button>`;
  row.querySelector('.cat-filter-btn').onclick=()=>{ currentCatFilter=c.id; currentFilter='all'; document.querySelectorAll('.sb-btn[data-filter]').forEach(b=>b.classList.remove('active')); document.querySelector('.sb-btn[data-filter="all"]')?.classList.add('active'); renderCategories(); renderBoard(); };
  row.querySelector('.cat-rename-btn').onclick=(e)=>{ e.stopPropagation(); showCatEditInline(c.id, e.currentTarget); };
  row.querySelector('.cat-edit-btn').onclick=(e)=>{ e.stopPropagation(); if(confirm('소분류를 삭제할까요?')){ categories=categories.filter(x=>x.id!==c.id); items.forEach(i=>i.catIds=(i.catIds||[]).filter(id=>id!==c.id)); saveData(); renderAll(); } };
  return row;
}

function renderCategories(){
  const list=$('cat-list'); if(!list) return; list.innerHTML='';
  const {map,ungrouped}=groupByCategories();
  
  groups.forEach(g=>{
    const cats=map.get(g.id)||[]; const open=!collapsedGroups.has(g.id);
    const block=document.createElement('div'); block.className='group-block';
    const cnt=cats.reduce((sum,c)=>sum+items.filter(i=>i.catIds?.includes(c.id)).length,0);
    block.innerHTML=`<div class="group-header" data-gid="${g.id}"><span class="group-toggle ${open?'open':''}">▶</span><span class="group-title-line" style="background:${g.color||'var(--accent)'}"></span><span class="group-name" style="color:${g.color||'var(--t1)'}">${esc(g.name)}</span><span class="group-cnt">${cnt}</span><button class="group-rename-btn" title="이름·색상 수정">✎</button><button class="group-edit-btn" title="대분류 삭제">×</button></div>`;
    const children=document.createElement('div'); children.className='group-children'+(open?'':' collapsed');
    if(cats.length) cats.forEach(c=>children.appendChild(categoryRowNode(c))); else children.innerHTML='<div style="font-size:11px;color:var(--t4);padding:6px 10px;">소분류 없음</div>';
    block.appendChild(children);
    block.querySelector('.group-header').onclick=(e)=>{ if(e.target.classList.contains('group-edit-btn')||e.target.classList.contains('group-rename-btn')) return; collapsedGroups.has(g.id)?collapsedGroups.delete(g.id):collapsedGroups.add(g.id); persistCollapsedGroups(); renderCategories(); };
    block.querySelector('.group-rename-btn').onclick=(e)=>{ e.stopPropagation(); showGroupEditInline(g.id, e.currentTarget); };
    block.querySelector('.group-edit-btn').onclick=(e)=>{ e.stopPropagation(); if(confirm('대분류를 삭제할까요? 소분류는 그룹 없음으로 이동합니다.')){ groups=groups.filter(x=>x.id!==g.id); categories.forEach(c=>{ if(getCategoryGroupId(c)===g.id) setCategoryGroupId(c,''); }); saveData(); renderAll(); } };
    list.appendChild(block);
  });
  if(ungrouped.length){ const sec=document.createElement('div'); sec.className='ungrouped-section'; sec.innerHTML='<div class="sb-section" style="padding-top:8px;">그룹 없음</div>'; ungrouped.forEach(c=>sec.appendChild(categoryRowNode(c))); list.appendChild(sec); }
  
  renderNewCatGroupOptions(); renderModalCats(); renderDetailCatOptions(); renderAiFilters();
}

function renderColorSwatches(id){ const el=$(id); if(!el)return; el.innerHTML=CAT_COLORS.map(c=>`<span class="color-swatch" style="background:${c}"></span>`).join(''); }
function renderNewCatGroupOptions(){
  const sel=$('new-cat-group'); if(!sel) return;
  const cur=sel.value||'';
  sel.innerHTML='<option value="">그룹 없음</option>'+groups.map(g=>`<option value="${g.id}">${esc(g.name)}</option>`).join('');
  if([...sel.options].some(o=>o.value===cur)) sel.value=cur;
}
function showNewCatForm(){ $('new-cat-form').style.display='block'; renderNewCatGroupOptions(); renderColorSwatches('new-cat-colors'); }
function hideNewCatForm(){ $('new-cat-form').style.display='none'; }
function saveNewCat(){
  const name=$('new-cat-name').value.trim(); if(!name)return;
  const groupId=$('new-cat-group')?.value||'';
  categories.push({id:uid('c'),name,color:CAT_COLORS[categories.length%CAT_COLORS.length],groupId});
  $('new-cat-name').value=''; if($('new-cat-group')) $('new-cat-group').value='';
  hideNewCatForm(); normalizeCategoryGroups(); saveData(); renderAll();
}

function showNewGroupForm(){ $('new-group-form').style.display='block'; renderColorSwatches('new-group-colors'); }
function hideNewGroupForm(){ $('new-group-form').style.display='none'; }
function saveNewGroup(){
  const name=$('new-group-name').value.trim(); if(!name)return;
  const g={id:uid('g'),name,color:CAT_COLORS[groups.length%CAT_COLORS.length]};
  groups.push(g); collapsedGroups.delete(g.id); persistCollapsedGroups();
  $('new-group-name').value=''; hideNewGroupForm(); saveData(); renderAll();
}


function normalizeCatPickerName(name=''){
  return String(name).replace(/\s+/g,'').replace(/[·_\-]/g,'/').toLowerCase();
}
const CATEGORY_PICKER_FALLBACK_GROUPS=[
  {key:'format',name:'형식',color:'#3b9eff',cats:['이미지','영상','캐러셀','슬라이드/캐러셀','링크','아티클/링크']},
  {key:'ad',name:'광고/퍼포먼스',color:'#ff6b35',cats:['Meta 광고','메타광고','YouTube 광고','유튜브광고','쇼핑광고','쇼핑/검색광고','네이버쇼핑/검색광고/기타','TikTok 광고','Tiktok 광고','할인','할인소구']},
  {key:'content',name:'SNS/콘텐츠',color:'#00d4d4',cats:['인스타그램','Reels/숏폼','릴스/숏폼영상','숏폼','Blog/아티클','블로그/아티클','YouTube 콘텐츠','유튜브콘텐츠','밈/유머코드','밈','리뷰','리뷰/UGC']},
  {key:'commerce',name:'웹/커머스 UX',color:'#c8f060',cats:['웹사이트 페이지','웹사이트 구조','랜딩페이지','랜딩 페이지','상세페이지','PDP/상세페이지','이벤트프로모션','이벤트 프로모션','이벤트 페이지','쿠폰','쿠폰/혜택 UI']},
  {key:'campaign',name:'캠페인/프로모션',color:'#ffd23b',cats:['캠페인/프로모션','프로모션','기획전/프로모션','콜라보','바이럴','바이럴/참여형','시즌','시즌/기념일','협찬','협찬/인플루언서','후기']},
  {key:'visual',name:'비주얼 레퍼런스',color:'#7b5cfa',cats:['비주얼','무드/비주얼','레이아웃','카피','카피/문구','신제품','신제품/패키지']},
  {key:'shooting',name:'촬영/연출',color:'#ffaa3b',cats:['촬영/구도','촬영/연출','촬영연출','파인/일몰','소품/배경','상황/분위기','상황/무드','제품컷','사용컷','라이프스타일컷','디테일컷']},
  {key:'offline',name:'오프라인/공간',color:'#00d4d4',cats:['팝업','팝업스토어','오프라인팝업','오프라인/공간','매장진열','부스/전시','포토존','VMD']}
];
function findFallbackPickerGroup(cat){
  const key=normalizeCatPickerName(cat?.name||'');
  return CATEGORY_PICKER_FALLBACK_GROUPS.find(g=>g.cats.map(normalizeCatPickerName).includes(key))||null;
}
function getActualGroupByFallbackName(fg){
  const fgName=normalizeCatPickerName(fg.name);
  return groups.find(g=>normalizeCatPickerName(g.name||'')===fgName || normalizeCatPickerName(g.name||'').includes(fgName.split('/')[0]))||null;
}
function buildGroupedDetailCategoryPickerHtml(selectedIds=[]){
  if(!categories.length) return '<span style="font-size:11px;color:var(--t3)">카테고리 없음</span>';
  const selected=new Set(Array.isArray(selectedIds)?selectedIds:[]);
  const chip=(c)=>`<span class="cat-option-chip ${selected.has(c.id)?'selected':''}" data-id="${c.id}" style="${selected.has(c.id)?`background:${c.color};`:''}">${esc(c.name)}</span>`;
  const {map,ungrouped}=groupByCategories();
  const sections=[];
  groups.forEach(g=>{
    const cats=map.get(g.id)||[];
    if(!cats.length) return;
    sections.push(`<div class="cat-picker-group"><div class="cat-picker-group-title"><span class="cat-picker-group-line" style="background:${g.color||'var(--accent)'}"></span>${esc(g.name)}</div><div class="cat-picker-chip-row">${cats.map(chip).join('')}</div></div>`);
  });
  const fallbackBuckets=new Map();
  const ungroupedLeft=[];
  ungrouped.forEach(c=>{
    const fg=findFallbackPickerGroup(c);
    if(!fg){ ungroupedLeft.push(c); return; }
    if(!fallbackBuckets.has(fg.key)) fallbackBuckets.set(fg.key,{group:fg,cats:[]});
    fallbackBuckets.get(fg.key).cats.push(c);
  });
  CATEGORY_PICKER_FALLBACK_GROUPS.forEach(fg=>{
    const bucket=fallbackBuckets.get(fg.key);
    if(!bucket||!bucket.cats.length) return;
    const actual=getActualGroupByFallbackName(fg);
    const title=actual?.name||fg.name;
    const color=actual?.color||fg.color||'var(--accent)';
    sections.push(`<div class="cat-picker-group"><div class="cat-picker-group-title"><span class="cat-picker-group-line" style="background:${color}"></span>${esc(title)}</div><div class="cat-picker-chip-row">${bucket.cats.map(chip).join('')}</div></div>`);
  });
  if(ungroupedLeft.length){
    sections.push(`<div class="cat-picker-group"><div class="cat-picker-group-title"><span class="cat-picker-group-line" style="background:var(--t3)"></span>그룹 없음</div><div class="cat-picker-chip-row">${ungroupedLeft.map(chip).join('')}</div></div>`);
  }
  return sections.join('')||'<span style="font-size:11px;color:var(--t3)">카테고리 없음</span>';
}

// ─── Modal & File Handling ───
function renderModalCats(){ const el=$('modal-cat-options'); if(!el)return; el.innerHTML=categories.map(c=>`<span class="mcat-chip ${modalSelectedCats.includes(c.id)?'selected':''}" data-id="${c.id}" style="${modalSelectedCats.includes(c.id)?`background:${c.color};`:''}">${esc(c.name)}</span>`).join('')||'<span style="font-size:11px;color:var(--t3)">카테고리 없음</span>'; el.querySelectorAll('.mcat-chip').forEach(ch=>ch.onclick=()=>{const id=ch.dataset.id; modalSelectedCats=modalSelectedCats.includes(id)?modalSelectedCats.filter(x=>x!==id):[...modalSelectedCats,id]; renderModalCats();}); }
function openAddModal(){
  modalAddCollection=collectionPage==='detailPages'?'detailPages':'references';
  const isPdp=modalAddCollection==='detailPages';
  $('add-modal-title').textContent=isPdp?'상세페이지 추가':'레퍼런스 추가';
  pendingFile=null; pendingCarouselFiles=[]; modalSelectedCats=[];
  $('modal-file-name').textContent='';
  ['add-title','add-url','add-brand','add-source-url','add-notes','add-views','add-likes','add-comments'].forEach(id=>{$(id).value='';});
  $('add-title').placeholder=isPdp?'상세페이지 제목':'레퍼런스 제목';
  $('add-platform').closest('.form-row').hidden=isPdp;
  $('add-source-type').closest('.form-row').hidden=isPdp;
  $('add-social-metrics').hidden=isPdp;
  $('modal-facets').hidden=isPdp;
  $('modal-facets').innerHTML=isPdp?'':facetFieldsHTML('add',{});
  $('modal-pdp-fields').hidden=!isPdp;
  $('modal-pdp-fields').innerHTML=isPdp?detailPageClassificationHTML({},'add-pdp'):'';
  renderModalCats();
  switchModalTab('single');
  $('add-modal').classList.add('open');
}
function closeModal(id){ $(id)?.classList.remove('open'); }
function switchModalTab(mode){ modalMode=mode; $('modal-single-section').style.display=mode==='single'?'block':'none'; $('modal-carousel-section').style.display=mode==='carousel'?'block':'none'; $('modal-tab-single').style.background=mode==='single'?'var(--accent)':'none'; $('modal-tab-single').style.color=mode==='single'?'#fff':'var(--t2)'; $('modal-tab-carousel').style.background=mode==='carousel'?'var(--accent)':'none'; $('modal-tab-carousel').style.color=mode==='carousel'?'#fff':'var(--t2)'; }

function fileToItem(file, extra={}){
  const isVideo=(file.type||'').startsWith('video/');
  const previewSrc=URL.createObjectURL(file);
  const id=uid();
  const localBlobKey=extra.localBlobKey||`item:${id}`;
  const item={
    id, title: extra.title||file.name||'붙여넣기 이미지', type: isVideo?'video':'image', src: previewSrc, previewSrc,
    collectionKind:extra.collectionKind||'',
    detailPage:extra.detailPage?normalizeDetailPage(extra.detailPage):null,
    driveFileId:'', mimeType:file.type||'image/png', fileName:file.name||`paste_${Date.now()}.png`, localBlobKey,
    catIds:Array.isArray(extra.catIds)?extra.catIds:[], facets:{...cleanFacets(extra.facets),hex:extra.facets?.hex||''}, platform:extra.platform||'', brand:extra.brand||'', sourceType:extra.sourceType||'paste', sourceUrl:extra.sourceUrl||'',
    caption:extra.caption||'', hook:extra.hook||'', cta:extra.cta||'', imageCopy:extra.imageCopy||'', visualNotes:extra.visualNotes||'', contentNotes:extra.contentNotes||'', notes:extra.notes||'',
    carousel:Array.isArray(extra.carousel)?extra.carousel:[], ts:extra.ts||Date.now(), _file:file,
    socialMetrics:normalizeSocialMetrics(extra.socialMetrics)
  };
  if(extra.collectionKind!=='visual'&&!isDetailPageItem(item))inheritTitleFacets(item);
  saveLocalBlob(localBlobKey,file,{fileName:item.fileName,mimeType:item.mimeType}).catch(console.warn);
  return item;
}

function handleModalFile(e){ pendingFile=e.target.files?.[0]||null; $('modal-file-name').textContent=pendingFile?pendingFile.name:''; if(pendingFile&&!$('add-title').value) $('add-title').value=pendingFile.name; }
function handleCarouselFiles(e){ pendingCarouselFiles=[...(e.target.files||[])]; const list=$('carousel-preview-list'); list.innerHTML=''; pendingCarouselFiles.forEach(f=>{const img=document.createElement('img'); img.src=URL.createObjectURL(f); img.style.cssText='width:64px;height:64px;object-fit:cover;border-radius:8px'; list.appendChild(img);}); $('carousel-count-label').textContent=`${pendingCarouselFiles.length}개 선택됨`; }

async function saveFromModal(){
  const isPdp=modalAddCollection==='detailPages';
  let socialMetrics;
  try{socialMetrics=isPdp?normalizeSocialMetrics():collectSocialMetricInputs('add');}catch(error){showToast(error.message,'error');return;}
  const base={
    socialMetrics,collectionKind:isPdp?'detailPage':'',
    detailPage:isPdp?normalizeDetailPage(readDetailPageClassification('add-pdp')):null,
    title:$('add-title').value.trim()||'제목없음',catIds:[...modalSelectedCats],
    platform:isPdp?'':$('add-platform').value,brand:$('add-brand').value,
    sourceType:isPdp?'manual':$('add-source-type').value,sourceUrl:$('add-source-url').value,
    notes:$('add-notes').value,facets:isPdp?{}:readFacetFields('add'),ts:Date.now()
  };
  const url=$('add-url').value.trim();
  if(modalMode==='carousel'){
    if(!pendingCarouselFiles.length){showToast('캐러셀 이미지를 선택해주세요','error');return;}
    const slides=pendingCarouselFiles.map(f=>{
      const sid=uid('s');
      const localBlobKey=`slide:${sid}`;
      saveLocalBlob(localBlobKey,f,{fileName:f.name,mimeType:f.type}).catch(console.warn);
      return {id:sid,src:URL.createObjectURL(f),previewSrc:URL.createObjectURL(f),mimeType:f.type,fileName:f.name,localBlobKey,_file:f};
    });
    items.push(normalizeItem({...base,type:'carousel',carousel:slides}));
  }else if(pendingFile){ items.push(fileToItem(pendingFile,base)); }
  else if(url){ items.push(normalizeItem({...base,src:url,type:guessType(url)})); }
  else { showToast('파일 또는 URL을 입력해주세요','error'); return; }
  const created=items[items.length-1];
  const previousFacets=new Map(items.slice(0,-1).map(item=>[item.id,item.facets]));
  if(created&&!isDetailPageItem(created)){inheritTitleFacets(created);if(!isEmptyClassification(created.facets))synchronizeTitleFacets(created);}
  if(!(await saveData())){
    // 저장 실패 시 추가 항목을 원상복구하고 입력 폼을 유지합니다.
    items=items.filter(item=>item!==created);
    items.forEach(item=>{if(previousFacets.has(item.id))item.facets=previousFacets.get(item.id);});
    if(created)showStorageFeedback('새 콘텐츠를 저장하지 못해 등록을 취소했습니다. 입력창의 내용은 유지됩니다. '+($('storage-feedback-message')?.textContent||''),'error');
    return;
  }
  closeModal('add-modal');renderAll();
}

function guessType(url){ const u=url.toLowerCase(); if(/\.(mp4|webm|mov|m4v)(\?|$)/.test(u))return'video'; if(/^https?:/.test(u)&&!/\.(png|jpe?g|gif|webp|svg)(\?|$)/.test(u))return'link'; return'image'; }
function addFromUrl(){ saveFromModal(); }
// 빠른 추가에서는 이미지 여러 장을 자동으로 하나의 캐러셀로 묶습니다.
// 파일명 자연 정렬(1,2,10)로 슬라이드 순서를 일관되게 유지합니다.
// 개별 파일의 _file / localBlobKey는 기존 업로드 및 로컬 복원 로직과 동일하게 보존합니다.
function quickCarouselFromFiles(imageFiles, sourceType='quick_add'){
  const sorted=[...imageFiles].sort((a,b)=>(a.name||'').localeCompare(b.name||'', 'ko', {numeric:true,sensitivity:'base'}));
  const slides=sorted.map((file,index)=>{
    const id=uid('s');
    const localBlobKey=`slide:${id}`;
    const previewSrc=URL.createObjectURL(file);
    const fileName=file.name||`image_${index+1}.png`;
    return {id,src:previewSrc,previewSrc,driveFileId:'',mimeType:file.type||'image/png',fileName,localBlobKey,_file:file};
  });
  const firstName=sorted[0].name||'이미지';
  const baseName=firstName.replace(/\.[^.]+$/,'').replace(/(?:[\s_-]+(?:\d{1,3}|slide[\s_-]*\d+))$/i,'').trim()||firstName.replace(/\.[^.]+$/,'');
  return normalizeItem({
    id:uid('car'),title:`${baseName} 외 ${sorted.length-1}장`,type:'carousel',
    carousel:slides,sourceType,ts:Date.now()
  });
}

async function addQuickFiles(inputFiles, sourceType='quick_add'){
  const all=[...(inputFiles||[])];
  const images=all.filter(f=>(f.type||'').startsWith('image/'));
  const videos=all.filter(f=>(f.type||'').startsWith('video/'));
  const ignored=all.length-images.length-videos.length;
  if(!images.length&&!videos.length){showToast('이미지 또는 영상 파일만 추가할 수 있습니다.','error');return {carousel:0,single:0,ignored};}

  const visualFiles=[...images,...videos].filter(file=>visualFilenameMatch(file.name));
  const normalImages=images.filter(file=>!visualFilenameMatch(file.name));
  const normalVideos=videos.filter(file=>!visualFilenameMatch(file.name));
  const previousItemIds=new Set(items.map(x=>x.id));
  const previousVisualIds=new Set(visualItems.map(x=>x.id));
  visualFiles.forEach(file=>visualItems.push(makeVisualItem(file)));
  let carousel=0;
  if(normalImages.length>=2){
    items.push(quickCarouselFromFiles(normalImages,sourceType));
    carousel=1;
  }else if(normalImages.length===1){
    items.push(fileToItem(normalImages[0],{sourceType}));
  }
  // 기존 레퍼런스: 여러 이미지 → 캐러셀 / 영상 → 개별 등록.
  normalVideos.forEach(file=>items.push(fileToItem(file,{sourceType})));
  if(!(await saveData())){
    items=items.filter(item=>previousItemIds.has(item.id));
    visualItems=visualItems.filter(item=>previousVisualIds.has(item.id));
    return {carousel:0,single:0,ignored,error:'브라우저 저장 실패'};
  }
  renderAll();
  const single=(normalImages.length===1?1:0)+normalVideos.length;
  const summary=[carousel?`이미지 ${normalImages.length}장 → 캐러셀 1개`:'',single?`단일 파일 ${single}개`:'',visualFiles.length?`비주얼 보관함 ${visualFiles.length}개`:'',ignored?`지원하지 않는 파일 ${ignored}개 제외`:''].filter(Boolean).join(' · ');
  showToast(`${summary} 추가 완료 · Drive 저장은 수동입니다.`, 'success');
  showQuickAddResult(images.length+videos.length, !videos.length ? '장' : '개');
  return {carousel,single,ignored};
}

async function handleFileInput(e){
  const files=[...(e.target.files||[])];
  e.target.value=''; // 같은 파일도 다시 선택 가능
  if(files.length)await addQuickFiles(files,'quick_upload');
}
function onDragOver(e){ e.preventDefault(); if(e.dataTransfer) e.dataTransfer.dropEffect='copy'; e.currentTarget.classList.add('dragover'); }
function onDragLeave(){ $('drop-zone')?.classList.remove('dragover'); $('paste-bar')?.classList.remove('dragover'); }
async function onDrop(e){
  e.preventDefault();
  $('drop-zone')?.classList.remove('dragover'); $('paste-bar')?.classList.remove('dragover');
  const files=[...(e.dataTransfer?.files||[])];
  if(files.length)await addQuickFiles(files,'quick_drop');
}
function dzClick(e){ if(e.target.id!=='paste-btn' && e.target.id!=='paste-upload-btn') $('file-input')?.click(); }
function onDzPaste(e){ handlePaste(e.clipboardData); }

// ─── Paste Logic ───
async function addPastedFiles(files,collectionKind){
  const arr=[...files].filter(f=>/^image\//.test(f.type||'') || /^video\//.test(f.type||''));
  if(!arr.length) return 0;
  arr.forEach((f,i)=>{
    const safeName=f.name&&f.name!=='image.png'?f.name:`paste_${Date.now()}_${i}.${((f.type||'image/png').split('/')[1]||'png').replace('jpeg','jpg')}`;
    const file=f.name?f:new File([f],safeName,{type:f.type||'image/png'});
    items.unshift(fileToItem(file,{title:safeName,sourceType:'paste',collectionKind}));
  });
  if(!(await saveData()))return 0;
  renderAll();
  return arr.length;
}

function handlePaste(cd){
  if(!cd) return;
  const collectionKind=collectionPage==='detailPages'?'detailPage':'';
  let added=0;
  const files=[...(cd.files||[])].filter(f=>/^image\//.test(f.type||'') || /^video\//.test(f.type||''));
  if(files.length){ addPastedFiles(files,collectionKind).then(n=>{ if(n){showQuickAddResult(n);showToast(`${n}개 붙여넣기 완료`,'success');} }); return; }
  
  const stringJobs=[];
  for(const item of cd.items||[]){
    if(item.kind==='file'){
      const f=item.getAsFile();
      if(f && (/^image\//.test(f.type||'') || /^video\//.test(f.type||''))){ items.unshift(fileToItem(f,{sourceType:'paste',collectionKind})); added++; }
    }else if(item.kind==='string' && item.type==='text/plain'){
      stringJobs.push(new Promise(resolve=>item.getAsString(s=>{ const url=(s||'').trim(); if(/^https?:\/\//.test(url)){ items.unshift(normalizeItem({id:uid(),title:url.split('/').pop()||'URL 레퍼런스',src:url,type:guessType(url),sourceType:'paste_url',collectionKind,ts:Date.now()})); added++; } resolve(); })));
    }
  }
  Promise.all(stringJobs).then(async()=>{ if(added&&await saveData()){ renderAll(); showQuickAddResult(added); showToast(`${added}개 붙여넣기 완료`,'success'); } });
}

async function tryClipboardPaste(e){ 
  e?.stopPropagation(); 
  await readClipboardNow(e); 
}

async function readClipboardNow(e){
  e?.stopPropagation?.();
  const collectionKind=collectionPage==='detailPages'?'detailPage':'';
  try{
    if(navigator.clipboard?.read){
      const entries=await navigator.clipboard.read();
      let added=0;
      for(const entry of entries){
        for(const type of entry.types){
          if(type.startsWith('image/')){
            const blob=await entry.getType(type);
            const ext=(type.split('/')[1]||'png').replace('jpeg','jpg');
            const file=new File([blob],`paste_${Date.now()}_${added}.${ext}`,{type});
            items.unshift(fileToItem(file,{sourceType:'paste',collectionKind})); added++;
          }else if(type==='text/plain'){
            const text=await (await entry.getType(type)).text(); const url=text.trim();
            if(/^https?:\/\//.test(url)){ items.unshift(normalizeItem({id:uid(),title:url.split('/').pop()||'URL 레퍼런스',src:url,type:guessType(url),sourceType:'paste_url',collectionKind,ts:Date.now()})); added++; }
          }
        }
      }
      if(added){ if(await saveData()){renderAll();showQuickAddResult(added);showToast(`${added}개 붙여넣기 완료`,'success');} return; }
    }
    const text=await navigator.clipboard.readText();
    if(/^https?:\/\//.test(text.trim())){ if(await addUrlItem(text.trim(),collectionKind)){showQuickAddResult(1);showToast('URL 붙여넣기 완료','success');} return; }
    showToast('클립보드에서 이미지나 URL을 찾지 못했어요','error');
  }catch(err){ console.error(err); showToast('브라우저 권한상 Ctrl+V를 눌러 붙여넣어주세요','error'); }
}

async function addUrlItem(url,collectionKind=''){ items.push(normalizeItem({id:uid(),title:url.split('/').pop()||'URL 레퍼런스',src:url,type:guessType(url),collectionKind,ts:Date.now()})); const saved=await saveData(); if(saved)renderAll(); return saved; }

function installReliablePasteListener(){
  if(window.__refboardPasteInstalled) return;
  window.__refboardPasteInstalled=true;
  document.addEventListener('paste',(e)=>{
    const tag=document.activeElement?.tagName?.toLowerCase();
    const editable=document.activeElement?.isContentEditable;
    if(tag==='input'||tag==='textarea'||editable) return;
    e.preventDefault(); handlePaste(e.clipboardData);
  },true);
}

// ─── Download Helpers ───
function isDownloadableItem(it){
  if(!it) return false;
  if(it.type==='image'||it.type==='video') return true;
  if(it.type==='carousel') return Array.isArray(it.carousel) && it.carousel.length>0;
  return false;
}

function safeFileName(name='refboard-media'){
  return String(name||'refboard-media').replace(/[\\/:*?"<>|]+/g,'_').replace(/\s+/g,' ').trim().slice(0,120)||'refboard-media';
}

function extFromMime(mime='',fallback='png'){
  const m=String(mime||'').toLowerCase();
  if(m.includes('jpeg')) return 'jpg';
  if(m.includes('png')) return 'png';
  if(m.includes('webp')) return 'webp';
  if(m.includes('gif')) return 'gif';
  if(m.includes('svg')) return 'svg';
  if(m.includes('mp4')) return 'mp4';
  if(m.includes('webm')) return 'webm';
  if(m.includes('quicktime')) return 'mov';
  return fallback;
}

function ensureFileExt(name,media){
  const current=safeFileName(name||media.fileName||media.title||'refboard-media');
  if(/\.[a-z0-9]{2,5}$/i.test(current)) return current;
  return `${current}.${extFromMime(media.mimeType,media.type==='video'?'mp4':'png')}`;
}

async function blobFromMedia(media){
  if(!media) return null;
  if(media._file) return media._file;
  if(media.localBlobKey){
    const local=await getLocalBlob(media.localBlobKey);
    if(local) return local;
  }
  if(media.driveFileId) return await getDriveBlob(media.driveFileId,media.mimeType);
  if(media.src && String(media.src).startsWith('blob:')) return await (await fetch(media.src)).blob();
  if(media.src && String(media.src).startsWith('data:')) return await (await fetch(media.src)).blob();
  if(media.src && /^https?:\/\//.test(media.src)){
    try{
      const res=await fetch(media.src,{mode:'cors'});
      if(res.ok) return await res.blob();
    }catch(e){ console.warn('외부 URL blob 다운로드 실패:', e); }
  }
  return null;
}

function triggerDownload(blobOrUrl,filename){
  const a=document.createElement('a');
  let href=blobOrUrl;
  if(blobOrUrl instanceof Blob) href=URL.createObjectURL(blobOrUrl);
  a.href=href;
  a.download=filename;
  a.rel='noopener';
  document.body.appendChild(a);
  a.click();
  setTimeout(()=>{
    a.remove();
    if(blobOrUrl instanceof Blob) URL.revokeObjectURL(href);
  },700);
}

async function downloadMediaTarget(media,filename){
  const name=ensureFileExt(filename,media);
  const blob=await blobFromMedia(media);
  if(blob){ triggerDownload(blob,name); return true; }
  if(media?.src){
    triggerDownload(media.src,name);
    return true;
  }
  return false;
}

async function downloadItemMedia(id){
  const it=items.find(i=>i.id===id);
  if(!it){ showToast('다운로드할 항목을 찾지 못했어요','error'); return; }
  try{
    if(it.type==='carousel'){
      const slides=(it.carousel||[]).filter(Boolean);
      if(!slides.length){ showToast('다운로드할 캐러셀 이미지가 없어요','error'); return; }
      let done=0;
      for(let idx=0; idx<slides.length; idx++){
        const s=slides[idx];
        const base=`${safeFileName(it.title||'carousel')}_${String(idx+1).padStart(2,'0')}_${safeFileName(s.fileName||s.title||'slide')}`;
        if(await downloadMediaTarget(s,base)) done++;
      }
      showToast(`${done}개 다운로드 시작`,'success');
      return;
    }
    const ok=await downloadMediaTarget(it,it.fileName||it.title||'refboard-media');
    showToast(ok?'다운로드 시작':'다운로드할 미디어가 없어요',ok?'success':'error');
  }catch(e){ console.error(e); showToast('다운로드 실패: Drive 연결 또는 외부 URL 권한을 확인해주세요','error'); }
}

// ─── Detail View ───
function carouselThumbStrip(it){
  if(!Array.isArray(it.carousel)||!it.carousel.length) return '<div class="detail-helper">캐러셀 슬라이드가 없습니다.</div>';
  return `<div class="detail-section-title">CAROUSEL ITEMS · ${it.carousel.length}개</div><div class="carousel-detail-grid" id="carousel-detail-grid"></div>`;
}
function mountCarouselDetailMedia(it){
  const grid=$('carousel-detail-grid'); if(!grid || !Array.isArray(it.carousel)) return;
  grid.innerHTML='';
  it.carousel.forEach((s,idx)=>{
    const wrap=document.createElement('div'); wrap.className='carousel-detail-item';
    const media=document.createElement((s.mimeType||'').startsWith('video/')?'video':'img');
    if(media.tagName==='VIDEO') media.controls=true;
    markMediaElement(media,it.id,s.id||'');
    bindDriveMedia(media,s); wrap.appendChild(media);
    const cap=document.createElement('div'); cap.className='carousel-detail-caption'; cap.textContent=`${idx+1}. ${s.fileName||s.title||'slide'}`;
    wrap.appendChild(cap); grid.appendChild(wrap);
  });
}

function findBoardCardById(id){
  const safeId=String(id||'');
  return [...document.querySelectorAll('#board .ref-card, #pdp-board .ref-card')]
    .find(card=>card.dataset.itemId===safeId)||null;
}

function openDetail(id){
  const boardWrap=$(collectionPage==='detailPages'?'pdp-board-scroll':'board-wrap');
  const clickedCard=findBoardCardById(id);
  const anchorTop=clickedCard?.getBoundingClientRect().top ?? null;
  const fallbackScrollTop=boardWrap?.scrollTop ?? 0;

  selectedId=id;

  // 클릭한 카드 DOM을 유지해 사용자가 보고 있던 위치가 사라지지 않게 합니다.
  document.querySelectorAll('#board .ref-card.selected')
    .forEach(card=>card.classList.remove('selected'));
  clickedCard?.classList.add('selected');

  renderDetail();
  $('detail-panel')?.classList.add('open');

  // 패널이 열리며 카드 열 수가 바뀌어도 선택한 카드가 같은 화면 높이에 남도록 보정합니다.
  if(boardWrap && clickedCard && anchorTop!==null){
    requestAnimationFrame(()=>{
      requestAnimationFrame(()=>{
        const afterTop=clickedCard.getBoundingClientRect().top;
        boardWrap.scrollTop += (afterTop-anchorTop);
      });
    });
  }else if(boardWrap){
    boardWrap.scrollTop=fallbackScrollTop;
  }
}

function closeDetail(){
  const boardWrap=$(collectionPage==='detailPages'?'pdp-board-scroll':'board-wrap');
  const currentCard=selectedId ? findBoardCardById(selectedId) : null;
  const anchorTop=currentCard?.getBoundingClientRect().top ?? null;
  const fallbackScrollTop=boardWrap?.scrollTop ?? 0;

  selectedId=null;
  $('detail-panel')?.classList.remove('open');
  currentCard?.classList.remove('selected');

  if(boardWrap && currentCard && anchorTop!==null){
    requestAnimationFrame(()=>{
      requestAnimationFrame(()=>{
        const afterTop=currentCard.getBoundingClientRect().top;
        boardWrap.scrollTop += (afterTop-anchorTop);
      });
    });
  }else if(boardWrap){
    boardWrap.scrollTop=fallbackScrollTop;
  }
}
function renderDetailCatOptions(){ const it=items.find(i=>i.id===selectedId); const el=$('detail-cat-options'); if(!el||!it)return; if(!Array.isArray(it.catIds)) it.catIds=[]; el.innerHTML=buildGroupedDetailCategoryPickerHtml(it.catIds); el.querySelectorAll('.cat-option-chip').forEach(ch=>ch.onclick=()=>{const id=ch.dataset.id; it.catIds=it.catIds.includes(id)?it.catIds.filter(x=>x!==id):[...it.catIds,id]; saveData(); renderAll(); renderDetail();}); }

function renderDetail(){
  const it=items.find(i=>i.id===selectedId); if(!it)return;
  const m=$('detail-media'); if(!m)return; m.innerHTML='';
  let el;
  if(it.type==='video'){ el=document.createElement('video'); el.controls=true; markMediaElement(el,it.id,it.id); bindDriveMedia(el,it); m.appendChild(el); }
  else if(it.type==='carousel'){ const first=it.carousel?.[0]; if(first){ el=document.createElement((first.mimeType||'').startsWith('video/')?'video':'img'); if(el.tagName==='VIDEO') el.controls=true; markMediaElement(el,it.id,first.id||''); bindDriveMedia(el,first); m.appendChild(el); } }
  else if(it.type==='link'){ /* 미디어 영역 무시 */ }
  else{ el=document.createElement('img'); markMediaElement(el,it.id,it.id); bindDriveMedia(el,it); m.appendChild(el); }
  
  renderDetailCatOptions();
  const f=$('detail-fields'); if(!f) return;
  if(isDetailPageItem(it)){
    f.innerHTML=detailPageEditorHTML(it);
    mountCarouselDetailMedia(it);
    return;
  }
  f.innerHTML=`
    ${it.type==='carousel'?carouselThumbStrip(it):''}
    <div class="detail-section-title">수정</div>
    <div class="form-row"><label class="form-label">제목</label><input class="detail-input" id="detail-edit-title" value="${esc(it.title||'')}"></div>
    <div class="form-row"><label class="form-label">브랜드</label><input class="detail-input" id="detail-edit-brand" value="${esc(it.brand||'')}"></div>
    ${socialMetricInputsHTML('detail',it.socialMetrics)}
    ${it.type==='video'?'<p class="detail-helper">영상은 아래 콘텐츠 분석 분야 및 태그를 직접 선택한 뒤 <b>수정 저장</b>을 눌러주세요.</p>':''}
    <div class="facet-editor" id="detail-facets-block">${facetFieldsHTML('detail',it.facets)}</div>
    <div class="form-row"><label class="form-label">원본 링크</label><input class="detail-input" id="detail-edit-link" value="${esc(it.sourceUrl||(it.type==='link'?it.src:'')||'')}" placeholder="https://"><button class="detail-btn" onclick="const u=$('detail-edit-link').value;if(/^https?:\/\//i.test(u))window.open(u,'_blank','noopener')">원본 열기</button></div>
    <div class="form-row"><label class="form-label">기타 메모</label><textarea class="detail-input" id="detail-edit-notes" rows="5">${esc(it.notes||'')}</textarea></div>
    <p class="detail-helper">입력칸·분류 태그: Enter로 수정 저장 · 메모: Enter로 줄바꿈, Ctrl/⌘ + Enter로 저장</p>
    <div class="detail-actions">
      <button id="detail-save-btn" type="button" class="detail-btn primary" onclick="saveDetailEdits()">수정 저장</button>
      <button type="button" class="detail-btn" onclick="moveItemCollection(selectedId,'detailPage')">상세페이지로 분류</button>
      <button type="button" class="detail-btn" onclick="copyReferenceToVisual(selectedId)">비주얼로 추가</button>
      ${isDownloadableItem(it)?'<button class="detail-btn" onclick="downloadItemMedia(selectedId)">다운로드</button>':''}
      <button class="detail-btn" onclick="renderDetail()">되돌리기</button>
      <button class="detail-btn" style="color:var(--red)" onclick="deleteItem(selectedId)">삭제</button>
    </div>
    <hr class="detail-divider">
    <div class="detail-field"><div class="detail-key">TYPE</div><div class="detail-val">${esc(it.type||'-')}</div></div>
    <div class="detail-field"><div class="detail-key">DRIVE FILE ID</div><div class="detail-val">${esc(it.driveFileId||'-')}</div></div>
  `;
  mountCarouselDetailMedia(it);
}

// 상세 패널의 입력칸과 분류 태그는 Enter 한 번으로 기존 '수정 저장' 버튼을 실행합니다.
// 메모는 Enter 줄바꿈을 보존하고 Ctrl/⌘+Enter만 저장합니다.
// 한글 조합(IME) 확정 Enter, 다른 버튼/링크의 기본 키보드 동작은 가로채지 않습니다.
const detailImeFinishedAt=new WeakMap();
function handleDetailSaveKeydown(event){
  if(event.key!=='Enter'||event.defaultPrevented||event.repeat||event.isComposing||event.keyCode===229)return;
  if(!selectedId||!$('detail-panel')?.classList.contains('open'))return;
  const target=event.target;
  if(!target||typeof target.matches!=='function')return;
  if(target.closest('button, a, select, summary, [contenteditable="true"], [role="button"], [role="link"]'))return;
  if(!target.matches('input, textarea'))return;
  if(Date.now()-(detailImeFinishedAt.get(target)||0)<120)return;
  if(event.altKey||(event.shiftKey&&!event.ctrlKey&&!event.metaKey))return;
  if(target.matches('textarea')&&!event.ctrlKey&&!event.metaKey)return;
  event.preventDefault();
  $('detail-save-btn')?.click();
}

async function saveDetailEdits(){
  const it=items.find(i=>i.id===selectedId); if(!it)return;
  let socialMetrics;
  try{socialMetrics=$('detail-views')?collectSocialMetricInputs('detail',it.socialMetrics):it.socialMetrics;}catch(error){showToast(error.message,'error');return;}
  it.socialMetrics=socialMetrics;
  it.title=$('detail-edit-title')?.value.trim()||'제목없음';
  it.brand=$('detail-edit-brand')?.value.trim()||'';
  if($('detail-facets-block'))it.facets=readFacetFields('detail',it.facets);
  if($('pdp-product-category')){it.detailPage=readDetailPageEditorFields(it.detailPage);it.detailPage.manualEditedAt=new Date().toISOString();}
  if(!isDetailPageItem(it))synchronizeTitleFacets(it);
  it.sourceUrl=$('detail-edit-link')?.value||'';
  if(it.type==='link' && it.sourceUrl) it.src=it.sourceUrl;
  if((it.type==='image'||it.type==='video') && !it.src && isDirectMediaUrl(it.sourceUrl)) it.src=it.sourceUrl;
  if(!it.driveFileId) it.driveFileId=extractGoogleDriveFileId(it.src)||extractGoogleDriveFileId(it.sourceUrl)||'';

  it.notes=$('detail-edit-notes')?.value||'';
  if(!(await saveData()))return; // 실패 시 입력창을 유지하고 성공 메시지를 띄우지 않습니다.
  renderAll();renderDetail();
  showToast('브라우저 수정 저장 완료 · Drive 저장은 별도','success');
}



// GitHub Pages 단독 배포: 모든 분류는 브라우저에서 수동으로 저장합니다.
// 기존 브라우저에 남아 있을 수 있는 AI 연동 키만 삭제합니다.
function clearLegacyBrowserApiKeys(){
  ['refboard_openai_classification_key','refboard_api_key_openai','refboard_openai_key','refboard_classification_gateway_url'].forEach(k=>localStorage.removeItem(k));
}


// ─── 상세페이지 모음: 수집된 원본 그대로, 소구포인트만 구조적으로 기록 ───
// 원본이 긴 상세페이지 이미지도 글자가 읽히도록 전체 길이로 펼쳐 봅니다.
function openDetailPagePreview(id){
  const it=items.find(item=>item.id===id);if(!it)return;
  if(it.type==='link'){
    const url=it.sourceUrl||it.src;
    if(/^https?:\/\//i.test(url))window.open(url,'_blank','noopener,noreferrer');
    else showToast('열 수 있는 원본 링크가 없습니다.','error');
    return;
  }
  const modal=$('pdp-preview-modal'),content=$('pdp-preview-media');if(!modal||!content)return;
  content.replaceChildren();
  const media=it.type==='carousel'?(it.carousel||[]):[it];
  if(!media.length){showToast('표시할 원본 미디어가 없습니다.','error');return;}
  $('pdp-preview-title').textContent=it.title||'상세페이지 전체 보기';
  media.forEach((slide,index)=>{
    const wrapper=document.createElement('section');wrapper.className='pdp-preview-slide';
    if(media.length>1){const header=document.createElement('div');header.className='pdp-preview-slide-title';header.textContent=`${index+1} / ${media.length}`;wrapper.append(header);}
    const video=(slide.mimeType||'').startsWith('video/')||(it.type==='video');
    const element=document.createElement(video?'video':'img');
    if(video)element.controls=true;else element.alt=`${it.title||'상세페이지'} · ${index+1}`;
    bindDriveMedia(element,slide);
    wrapper.append(element);content.append(wrapper);
  });
  modal.hidden=false;
}
function closeDetailPagePreview(){const modal=$('pdp-preview-modal');if(!modal)return;modal.hidden=true;$('pdp-preview-media')?.replaceChildren();}

function detailPageClassificationHTML(p,prefix,appealOptions=PDP_APPEALS){
  const presetCats=[...new Set([...PDP_PRODUCT_CATEGORIES,...detailPageItems().map(x=>x.detailPage?.productCategory).filter(Boolean)])];
  const sectionOptions=[...new Set([...PDP_SECTIONS,...(p.sections||[])])];
  const checkTags=(name,values,chosen=[])=>`<div id="${prefix}-${name}" class="pdp-tag-list">${values.map(v=>`<label class="pdp-check"><input type="checkbox" value="${esc(v)}" ${chosen.includes(v)?'checked':''}><span>${esc(v)}</span></label>`).join('')}</div>`;
  return `
    <div class="form-row"><label class="form-label" for="${prefix}-product-category">제품 카테고리</label><input id="${prefix}-product-category" class="detail-input" list="${prefix}-category-suggestions" value="${esc(p.productCategory||'')}" placeholder="예: 주방세제 · 직접 입력 가능"><datalist id="${prefix}-category-suggestions">${presetCats.map(v=>`<option value="${esc(v)}"></option>`).join('')}</datalist></div>
    <div class="pdp-editor-group"><h3>소구 포인트 <small>복수 선택 · 구체적 판매 주장을 자동 생성하지 않습니다</small></h3>${checkTags('point-tags',appealOptions,p.appeals)}${prefix==='pdp'?`<div class="pdp-custom-row"><input class="detail-input" id="pdp-new-tag" placeholder="새 소구 분류 추가" onkeydown="if(event.key==='Enter'&&!event.isComposing){event.preventDefault();event.stopPropagation();addCustomPdpTag()}"><button type="button" class="detail-btn" onclick="addCustomPdpTag()">추가</button></div>`:''}</div>
    <div class="pdp-editor-group"><h3>상세페이지 구성 단계 <small>해당 페이지에서 확인한 구간만 선택</small></h3>${checkTags('sections',sectionOptions,p.sections)}</div>
  `;
}
function detailPageEditorHTML(it){
  const p=normalizeDetailPage(it.detailPage);
  const appealOptions=[...new Set([...PDP_APPEALS,...p.appeals,...p.appealEntries.map(e=>e.type).filter(Boolean)])];
  return `
    ${it.type==='carousel'?carouselThumbStrip(it):''}
    <div class="pdp-editor-heading"><strong>상세페이지 소구 분석</strong><span>제품 카테고리·소구 포인트·페이지 구성 요소를 정리하세요. 기존 자료와 미디어 원본은 그대로 유지됩니다.</span></div>
    <div class="form-row"><label class="form-label">제목</label><input id="detail-edit-title" class="detail-input" value="${esc(it.title||'')}"></div>
    <div class="form-row"><label class="form-label">브랜드</label><input id="detail-edit-brand" class="detail-input" value="${esc(it.brand||'')}"></div>
    ${detailPageClassificationHTML(p,'pdp',appealOptions)}
    <div class="form-row"><label class="form-label">메인 카피·후킹</label><textarea class="detail-input" id="pdp-hero-copy" rows="2" placeholder="상세페이지에 실제 쓰인 문구를 기록">${esc(p.heroCopy)}</textarea></div>
    <div class="pdp-editor-group"><div class="pdp-row-heading"><h3>소구 포인트별 메모 <small>하나의 페이지에서 여러 포인트를 나눠 기록</small></h3><button type="button" class="detail-btn" onclick="addDetailAppealEntry()">+ 항목 추가</button></div><div id="pdp-appeal-entries">${p.appealEntries.map(entry=>detailAppealEntryHTML(entry,appealOptions)).join('')}</div><p class="pdp-help">카피와 근거는 실제 상세페이지에서 확인한 내용만 적어주세요. 근거가 확인되지 않으면 비워둘 수 있습니다.</p></div>
    <div class="form-row"><label class="form-label">상세페이지 전개·구성 메모</label><textarea class="detail-input" id="pdp-structure-note" rows="3" placeholder="첫 화면 → 제품 설명 → 근거 → 구매 유도 등 관찰한 흐름">${esc(p.structureNote)}</textarea></div>
    <div class="form-row"><label class="form-label">원본 링크</label><input class="detail-input" id="detail-edit-link" value="${esc(it.sourceUrl||(it.type==='link'?it.src:'')||'')}" placeholder="https://"><button class="detail-btn" type="button" onclick="const u=$('detail-edit-link').value;if(/^https?:\/\//i.test(u))window.open(u,'_blank','noopener')">원본 열기</button></div>
    <div class="form-row"><label class="form-label">기타 메모</label><textarea class="detail-input" id="detail-edit-notes" rows="3">${esc(it.notes||'')}</textarea></div>
    <p class="detail-helper">입력칸 Enter 저장 · 메모 Enter 줄바꿈 / Ctrl·⌘ + Enter 저장 · Drive 반영은 상단에서 별도 실행</p>
    <div class="detail-actions"><button id="detail-save-btn" type="button" class="detail-btn primary" onclick="saveDetailEdits()">수정 저장</button><button type="button" class="detail-btn" onclick="openDetailPagePreview(selectedId)">전체 보기</button><button type="button" class="detail-btn" onclick="moveItemCollection(selectedId,'references')">일반 레퍼런스로 이동</button>${isDownloadableItem(it)?'<button class="detail-btn" type="button" onclick="downloadItemMedia(selectedId)">다운로드</button>':''}<button class="detail-btn" type="button" onclick="renderDetail()">되돌리기</button><button class="detail-btn" style="color:var(--red)" type="button" onclick="deleteItem(selectedId)">삭제</button></div>
    <hr class="detail-divider"><div class="detail-field"><div class="detail-key">원본 미디어</div><div class="detail-val">${esc(it.type||'-')} · ${esc(it.driveFileId||'로컬/URL')}</div></div>`;
}
function detailAppealEntryHTML(entry={},allOptions=PDP_APPEALS){
  const options=[...new Set([...allOptions,entry.type].filter(Boolean))];
  return `<div class="pdp-appeal-entry" data-entry-id="${esc(entry.id||uid('pe'))}"><div class="pdp-entry-head"><select class="detail-input pdp-entry-type" aria-label="소구 분류"><option value="">소구 분류 선택</option>${options.map(v=>`<option value="${esc(v)}" ${entry.type===v?'selected':''}>${esc(v)}</option>`).join('')}</select><button type="button" class="detail-btn" onclick="this.closest('.pdp-appeal-entry').remove()" aria-label="이 소구 항목 삭제">제거</button></div><textarea class="detail-input pdp-entry-copy" rows="2" placeholder="관련 카피 / 전달 메시지">${esc(entry.copy||'')}</textarea><textarea class="detail-input pdp-entry-evidence" rows="2" placeholder="사용한 이미지·시험서·표현 근거 (확인된 경우만)">${esc(entry.evidence||'')}</textarea></div>`;
}
function addDetailAppealEntry(){
  const root=$('pdp-appeal-entries');if(!root)return;
  const selected=[...document.querySelectorAll('#pdp-point-tags input')].map(x=>x.value);
  root.insertAdjacentHTML('beforeend',detailAppealEntryHTML({},[...new Set([...PDP_APPEALS,...selected])]));
  root.lastElementChild?.querySelector('.pdp-entry-type')?.focus();
}
function addCustomPdpTag(){
  const input=$('pdp-new-tag'),root=$('pdp-point-tags');if(!input||!root)return;
  const value=input.value.trim();if(!value)return;
  if(value.length>40){showToast('소구 분류는 40자 이내로 입력해 주세요.','error');return;}
  const existing=[...root.querySelectorAll('input')].find(el=>el.value===value);
  if(existing){existing.checked=true;}else{
    const label=document.createElement('label');label.className='pdp-check';
    const check=document.createElement('input');check.type='checkbox';check.value=value;check.checked=true;
    const span=document.createElement('span');span.textContent=value;label.append(check,span);root.append(label);
    document.querySelectorAll('.pdp-entry-type').forEach(select=>{
      if(![...select.options].some(opt=>opt.value===value))select.add(new Option(value,value));
    });
  }
  input.value='';
}
function readDetailPageClassification(prefix){
  const checked=name=>[...document.querySelectorAll(`#${prefix}-${name} input[type="checkbox"]:checked`)].map(el=>el.value);
  return {productCategory:($(`${prefix}-product-category`)?.value||'').trim(),
    appeals:checked('point-tags'),sections:checked('sections')};
}
function readDetailPageEditorFields(base){
  const p=normalizeDetailPage(base);
  const classification=readDetailPageClassification('pdp');
  const entries=[...document.querySelectorAll('#pdp-appeal-entries .pdp-appeal-entry')].map(row=>({
    id:row.dataset.entryId||uid('pe'),
    type:row.querySelector('.pdp-entry-type')?.value||'',
    copy:row.querySelector('.pdp-entry-copy')?.value.trim()||'',
    evidence:row.querySelector('.pdp-entry-evidence')?.value.trim()||''
  })).filter(row=>row.type||row.copy||row.evidence);
  return {...p,...classification,
    appeals:[...new Set([...classification.appeals,...entries.filter(e=>e.copy||e.evidence).map(e=>e.type).filter(Boolean)])],
    heroCopy:$('pdp-hero-copy')?.value||'',
    structureNote:$('pdp-structure-note')?.value||'',appealEntries:entries};
}
function moveItemCollection(id,destination,options={}){
  const it=items.find(item=>item.id===id);if(!it)return;
  if(driveSaveBusy||copyDriveLoading||aiSyncBusy){showToast('Drive 작업 후 다시 분류해 주세요.','error');return;}
  const previous=it.collectionKind;
  it.collectionKind=destination==='detailPage'?'detailPage':'references';
  if(it.collectionKind==='detailPage'&&!it.detailPage)it.detailPage=normalizeDetailPage({});
  try{saveLocal();setManualDrivePending(true);}
  catch(error){it.collectionKind=previous;showToast('로컬 분류 저장에 실패했습니다.','error');return;}
  bulkSelectedIds.delete(id);
  if(!options.stayOnPage)setCollectionPage(it.collectionKind==='detailPage'?'detailPages':'references');
  else closeDetail();
  renderAll();
  showToast((it.collectionKind==='detailPage'?'상세페이지 모음으로 이동했습니다.':'일반 레퍼런스로 이동했습니다.')+' · Drive 저장 필요','success');
}
function renderDetailPageFilters(){
  const pages=detailPageItems();
  const cats=[...new Set([...PDP_PRODUCT_CATEGORIES,...pages.map(it=>it.detailPage?.productCategory).filter(Boolean)])];
  const points=[...new Set([...PDP_APPEALS,...pages.flatMap(it=>it.detailPage?.appeals||[])])];
  const sections=[...new Set([...PDP_SECTIONS,...pages.flatMap(it=>it.detailPage?.sections||[])])];
  for(const [id,options] of [['pdp-category-filter',cats],['pdp-appeal-filter',points],['pdp-section-filter',sections]]){
    const el=$(id);if(!el)return;
    const current=el.value;
    el.replaceChildren(new Option('전체', ''));
    options.forEach(value=>el.add(new Option(value,value)));
    el.value=options.includes(current)?current:'';
  }
}
function renderDetailPageCandidates(){
  const root=$('pdp-candidate-list'),section=$('pdp-candidates');if(!root||!section)return;
  const found=items.filter(isDetailPageCandidate);
  section.hidden=!found.length;
  root.replaceChildren();
  found.forEach(it=>{
    const row=document.createElement('div');row.className='pdp-candidate';
    const title=document.createElement('div');title.className='pdp-candidate-title';
    const strong=document.createElement('strong');strong.textContent=it.title||'제목 없음';
    const small=document.createElement('span');small.textContent=`${it.type==='video'?'영상':it.type==='carousel'?'캐러셀':'이미지/링크'} · 기존 혼합 카테고리 · 직접 확인 필요`;
    title.append(strong,small);row.append(title);
    const yes=document.createElement('button');yes.type='button';yes.className='tb-btn primary';yes.textContent='상세페이지로 분류';yes.onclick=()=>moveItemCollection(it.id,'detailPage');
    const no=document.createElement('button');no.type='button';no.className='tb-btn';no.textContent='일반 레퍼런스 유지';no.onclick=()=>moveItemCollection(it.id,'references');
    row.append(yes,no);root.append(row);
  });
  $('pdp-candidate-count').textContent=String(found.length);
}
function resetPdpFilters(){
  ['pdp-category-filter','pdp-appeal-filter','pdp-section-filter','pdp-classification-filter','pdp-media-filter','pdp-search'].forEach(id=>{if($(id))$(id).value='';});
  renderDetailPages();
}
function getFilteredDetailPageItems(){
  const q=($('pdp-search')?.value||'').trim().toLocaleLowerCase();
  const cat=$('pdp-category-filter')?.value||'', appeal=$('pdp-appeal-filter')?.value||'',
    section=$('pdp-section-filter')?.value||'',status=$('pdp-classification-filter')?.value||'',
    media=$('pdp-media-filter')?.value||'';
  return detailPageItems().filter(it=>{
    if(media&&it.type!==media)return false;
    const p=normalizeDetailPage(it.detailPage);
    if(cat&&p.productCategory!==cat)return false;
    if(appeal&&!p.appeals.includes(appeal))return false;
    if(section&&!p.sections.includes(section))return false;
    const hasClassification=!!(p.productCategory||p.appeals.length||p.sections.length||p.appealEntries.length);
    if(status==='classified'&&!hasClassification)return false;
    if(status==='unclassified'&&hasClassification)return false;
    return !q||[it.title,it.brand,it.sourceUrl,it.notes,p.productCategory,p.heroCopy,p.structureNote,...p.appeals,...p.sections,...p.appealEntries.flatMap(e=>[e.type,e.copy,e.evidence])].join(' ').toLocaleLowerCase().includes(q);
  }).sort((a,b)=>(Number(b.ts)||0)-(Number(a.ts)||0));
}
function renderDetailPages(){
  const root=$('pdp-board');if(!root)return;
  const pages=detailPageItems();
  const nav=$('pdp-nav-count');if(nav)nav.textContent=String(pages.length);
  const total=$('pdp-total');if(total)total.textContent=`${pages.length}개`;
  // 별도 상세페이지 탭이 열렸을 때만 미디어 카드 DOM을 구성해 불필요한 Drive 요청을 방지합니다.
  if(collectionPage!=='detailPages')return;
  renderDetailPageFilters();
  const filtered=getFilteredDetailPageItems();
  const q=($('pdp-search')?.value||'').trim().toLocaleLowerCase();
  const cat=$('pdp-category-filter')?.value||'',appeal=$('pdp-appeal-filter')?.value||'',section=$('pdp-section-filter')?.value||'',status=$('pdp-classification-filter')?.value||'';
  const count=$('pdp-visible');if(count)count.textContent=`${filtered.length}개 표시`;
  root.replaceChildren();
  updateBulkToolbars();
  if(!filtered.length){
    const empty=document.createElement('div');empty.className='copy-empty pdp-empty';
    const title=document.createElement('h3');title.textContent=q||['pdp-category-filter','pdp-appeal-filter','pdp-section-filter','pdp-classification-filter','pdp-media-filter'].some(id=>$(id)?.value)?'조건에 맞는 상세페이지가 없습니다.':'모아둔 상세페이지가 없습니다.';
    const help=document.createElement('p');help.textContent='기존 레퍼런스에서 상세페이지로 분류하거나 위의 추가 버튼을 사용하세요.';
    empty.append(title,help);root.append(empty);
  }else{
    // 원본 카드 생성/미디어 바인딩을 재사용합니다.
    filtered.forEach((it,index)=>root.append(cardNode(it,index)));
  }
  renderDetailPageCandidates();
}
function openDetailPageAddModal(){setCollectionPage('detailPages');openAddModal();}

// ─── Initialization ───
window.addEventListener('DOMContentLoaded',()=>{
  let cachedToken='';
  try{ cachedToken=restoreCachedDriveToken(); }catch(e){ console.warn(e); }
  clearLegacyBrowserApiKeys();
  loadLocal();
  if(migrateLegacyVisualAssignments()){
    try{saveLocal();setManualDrivePending(true);}
    catch(error){console.warn('기존 폴더 지정 항목 변환 실패:',error);}
  }
  initCopyCollection();
  const nav=document.querySelector('.collection-nav');
  const navResize=new ResizeObserver(positionCollectionIndicator);
  navResize.observe(nav);
  nav.querySelectorAll('button').forEach(button=>navResize.observe(button));
  positionCollectionIndicator();
  normalizeCategoryGroups();
  const taxonomyMigrated=ensureDefaultTaxonomy();
  installReliablePasteListener();
  removeItemsThatAreCarouselSlides();
  const repaired=repairAndPruneMediaItems();
  if(repaired.linked||repaired.removed||taxonomyMigrated){
    try{saveLocal();setManualDrivePending(true);}catch(error){showStorageFeedback(describeStorageError(error),'error');}
  }

  // 과거 레퍼런스 중 동일 제목이고 분류가 비어 있는 항목만 채움
  let filledFromTitles=0;
  items.forEach(it=>{if(isEmptyClassification(it.facets)){const existing=matchingClassification(it.title,it.id);if(existing){inheritTitleFacets(it);filledFromTitles++;}}});
  if(filledFromTitles){try{saveLocal();setManualDrivePending(true);}catch(error){showStorageFeedback(describeStorageError(error),'error');}}
  renderFacetFilters();
  renderAll();
  // renderDetail()은 필드 DOM을 다시 생성하므로 고정 컨테이너에 한 번만 위임 등록합니다.
  const detailFields=$('detail-fields');
  detailFields?.addEventListener('compositionend',event=>{
    if(event.target && typeof event.target==='object') detailImeFinishedAt.set(event.target,Date.now());
  });
  detailFields?.addEventListener('keydown',handleDetailSaveKeydown);
  document.addEventListener('keydown',event=>{
    const tag=event.target?.tagName?.toLowerCase();
    if(event.key==='/'&&!event.ctrlKey&&!event.metaKey&&!['input','textarea','select'].includes(tag)){
      event.preventDefault();$(collectionPage==='copies'?'copy-search':collectionPage==='detailPages'?'pdp-search':collectionPage==='pdfs'?'pdf-search':'search-input')?.focus();
    }
    if(event.key==='Escape'&&document.activeElement?.id==='search-input')document.activeElement.blur();
    if(event.key==='Escape'&&!$('pdp-preview-modal')?.hidden)closeDetailPagePreview();
  });

  updateDriveUi();

  // 캐시된 Drive 권한이 있으면 누락된 이미지 연결을 자동 복구합니다.
  if(cachedToken){
    requestAnimationFrame(()=>{
      syncItemsWithDriveAssets()
        .then(sync=>{
          const cleaned=repairAndPruneMediaItems();
          if(sync.linked||sync.added||sync.merged||cleaned.linked||cleaned.removed){
            try{saveLocal();setManualDrivePending(true);}catch(error){showStorageFeedback(describeStorageError(error),'error');}
            renderAll();
          }
        })
        .catch(err=>console.warn('Drive 미디어 자동 연결 생략:',err));
    });
  }
});

// ─── 카피 모음: 미디어 items와 분리, 기존 로컬/Drive JSON에 함께 저장 ───
let copyLinkedDraft=[];
function normalizeCopyNotes(value){
  if(!Array.isArray(value)) return [];
  const seen=new Set();
  return value.filter(n=>n&&typeof n==='object'&&typeof n.text==='string'&&n.text.trim()).map(n=>{
    let id=typeof n.id==='string'&&n.id?n.id:uid();
    if(seen.has(id)) id=uid(); seen.add(id);
    return {...n,id,text:n.text,reason:typeof n.reason==='string'?n.reason:'',linkedItemIds:Array.isArray(n.linkedItemIds)?[...new Set(n.linkedItemIds.filter(id=>typeof id==='string'))]:[],
      createdAt:Number.isFinite(n.createdAt)?n.createdAt:0,
      updatedAt:Number.isFinite(n.updatedAt)?n.updatedAt:0};
  });
}
function positionCollectionIndicator(){
  const indicator=document.querySelector('.collection-indicator');
  const active=indicator?.parentElement.querySelector('[aria-current="page"]');
  if(!active)return;
  indicator.style.width=`${active.offsetWidth-12}px`;
  indicator.style.transform=`translate(${active.offsetLeft+6}px,${active.offsetTop+active.offsetHeight-2}px)`;
}

function setCollectionPage(page){
  if(!['references','visuals','copies','detailPages','pdfs'].includes(page))page='references';
  collectionPage=page;
  const isCopy=collectionPage==='copies',isDetail=collectionPage==='detailPages';
  document.body.classList.toggle('copy-mode',isCopy);
  document.body.classList.toggle('pdp-mode',isDetail);
  const isPdf=collectionPage==='pdfs';
  document.body.classList.toggle('pdf-mode',isPdf);
  const isVisual=collectionPage==='visuals';
  document.body.classList.toggle('visual-mode',isVisual);
  $('visual-page').hidden=!isVisual;
  $('pdf-page').hidden=!isPdf;
  $('copy-page').hidden=!isCopy;
  $('detail-page').hidden=!isDetail;
  for(const name of ['references','visuals','copies','detailPages','pdfs']){
    const button=$('nav-'+name);
    if(name===collectionPage)button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  }
  closeDetail();
  closeVisualDetail();
  closeMobileSidebar();
  if(isCopy){renderCopies();renderCopyLinkPicker();}
  if(isDetail)renderDetailPages();
  if(isVisual)renderVisualGallery();
  if(isPdf)loadPdfLibrary();
  $('reference-more').hidePopover();
  positionCollectionIndicator();
  updateBulkToolbars();
}
function copyDraftChanged(){
  const note=copyNotes.find(n=>n.id===copyEditingId);
  return ($('copy-text')?.value||'')!==(note?.text||'')||($('copy-reason')?.value||'')!==(note?.reason||'')||JSON.stringify([...copyLinkedDraft].sort())!==JSON.stringify([...(note?.linkedItemIds||[])].sort());
}
function confirmCopyDraftDiscard(){
  return !copyDraftChanged()||confirm('아직 저장하지 않은 카피 입력 내용이 있습니다. 입력 내용을 버리고 계속할까요?');
}
function resetCopyForm(){
  copyEditingId=null; copyLinkedDraft=[]; $('copy-form')?.reset();renderCopyLinkPicker();
  $('copy-form-title').textContent='카피 수집하기';
  $('copy-save').textContent='카피 저장'; $('copy-cancel').hidden=true;
}
function cancelCopyEdit(){
  if(!confirmCopyDraftDiscard())return;
  resetCopyForm();$('copy-form-status').textContent='';
}
function commitCopyNotes(next){
  const previous=copyNotes;copyNotes=next;
  try{saveLocal();}catch(error){copyNotes=previous;throw error;}
  setManualDrivePending(true);renderCopies();
}
function saveCopyNote(event){
  event?.preventDefault();
  if(driveSaveBusy||aiSyncBusy||copyDriveLoading){$('copy-form-status').textContent='Drive 작업이 끝난 후 저장해 주세요.';return;}
  const text=$('copy-text').value.trim(),reason=$('copy-reason').value.trim();
  if(!text){$('copy-form-status').textContent='카피 문구를 입력해 주세요.';$('copy-text').focus();return;}
  const now=Date.now(),existing=copyNotes.find(n=>n.id===copyEditingId);
  if(copyEditingId&&!existing){$('copy-form-status').textContent='수정할 카피를 찾을 수 없습니다. 목록에서 다시 선택해 주세요.';return;}
  const note={...(existing||{}),id:existing?.id||uid(),text,reason,linkedItemIds:[...copyLinkedDraft],createdAt:existing?.createdAt||now,updatedAt:now};
  try{
    commitCopyNotes(existing?copyNotes.map(n=>n.id===note.id?note:n):[note,...copyNotes]);
    resetCopyForm();$('copy-form-status').textContent=existing?'수정 내용을 브라우저에 저장했습니다.':'카피를 브라우저에 저장했습니다.';
    $('copy-text').focus();
  }catch(error){$('copy-form-status').textContent='저장하지 못했습니다. 입력 내용은 유지됩니다. 브라우저 저장 공간을 확인해 주세요.';console.error(error);}
}
function editCopyNote(id){
  if(!confirmCopyDraftDiscard())return;
  const note=copyNotes.find(n=>n.id===id);if(!note)return;
  copyEditingId=id;copyLinkedDraft=[...(note.linkedItemIds||[])];renderCopyLinkPicker();$('copy-text').value=note.text;$('copy-reason').value=note.reason;
  $('copy-form-title').textContent='카피 수정하기';$('copy-save').textContent='수정 저장';$('copy-cancel').hidden=false;
  $('copy-form-status').textContent='';$('copy-text').focus();$('copy-form').scrollIntoView({behavior:'smooth',block:'nearest'});
}
function deleteCopyNote(id){
  if(driveSaveBusy||aiSyncBusy||copyDriveLoading){showToast('Drive 작업이 끝난 후 삭제해 주세요.','error');return;}
  if(!confirm('이 카피를 삭제할까요?'))return;
  try{commitCopyNotes(copyNotes.filter(n=>n.id!==id));if(copyEditingId===id)resetCopyForm();$('copy-form-status').textContent='카피를 삭제했습니다. Drive에도 반영하려면 상단에서 저장해 주세요.';}
  catch(error){showToast('삭제 내용을 저장하지 못했습니다.','error');}
}
async function copyNoteText(id){
  const note=copyNotes.find(n=>n.id===id);if(!note)return;
  try{await navigator.clipboard.writeText(note.text);showToast('카피 문구를 복사했습니다.','success');}
  catch(error){showToast('복사 권한이 없어 자동 복사하지 못했습니다. 문구를 선택해 복사해 주세요.','error');}
}
function renderCopies(){
  const root=$('copy-list');if(!root)return;
  $('copy-nav-count').textContent=copyNotes.length;$('copy-total').textContent=copyNotes.length;
  const query=($('copy-search').value||'').trim().toLocaleLowerCase();
  const notes=copyNotes.filter(n=>(n.text+' '+n.reason).toLocaleLowerCase().includes(query)).sort((a,b)=>b.createdAt-a.createdAt);
  root.replaceChildren();
  if(!notes.length){
    const empty=document.createElement('div');empty.className='copy-empty';
    const title=document.createElement('h3');title.textContent=query?'검색 결과가 없습니다.':'저장한 카피가 없습니다.';
    empty.append(title);root.append(empty);return;
  }
  notes.forEach(note=>{
    const card=document.createElement('article');card.className='copy-card';
    const top=document.createElement('div');top.className='copy-card-top';
    const mark=document.createElement('span');mark.className='copy-quote-mark';mark.textContent='“';mark.setAttribute('aria-hidden','true');
    const date=document.createElement('span');date.textContent=note.createdAt?new Date(note.createdAt).toLocaleDateString('ko-KR'):'';top.append(mark,date);
    const quote=document.createElement('blockquote');quote.textContent=note.text;
    const label=document.createElement('h3');label.textContent='좋았던 이유';
    const reason=document.createElement('p');reason.className='copy-reason';reason.textContent=note.reason||'아직 이유를 적지 않았어요.';
    const actions=document.createElement('div');actions.className='copy-card-actions';
    [['문구 복사',()=>copyNoteText(note.id)],['수정',()=>editCopyNote(note.id)],['삭제',()=>deleteCopyNote(note.id)]].forEach(([text,handler])=>{
      const button=document.createElement('button');button.type='button';button.textContent=text;button.addEventListener('click',handler);actions.append(button);
    });
    const links=document.createElement('div');links.className='copy-linked-buttons';
    (note.linkedItemIds||[]).forEach(id=>{
      const item=items.find(it=>it.id===id);
      const button=document.createElement('button');button.type='button';button.className='tb-btn';
      button.textContent=item?'콘텐츠 보기 · '+(item.title||'제목 없음'):'삭제된 콘텐츠';button.disabled=!item;
      button.addEventListener('click',()=>openCopyLinkedContent(id));links.append(button);
    });
    card.append(top,quote,label,reason,links,actions);root.append(card);
  });
}
function initCopyCollection(){
  $('copy-form').addEventListener('submit',saveCopyNote);
  $('copy-form').addEventListener('keydown',event=>{
    if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)&&!event.isComposing&&event.keyCode!==229){event.preventDefault();$('copy-form').requestSubmit();}
  });
  window.addEventListener('beforeunload',event=>{if(copyDraftChanged()){event.preventDefault();event.returnValue='';}});
}

function openCopyLinkedContent(id){
  if(!items.some(item=>item.id===id)){showToast('콘텐츠를 찾을 수 없습니다.','error');return;}
  setCollectionPage(isDetailPageItem(items.find(it=>it.id===id))?'detailPages':'references');openDetail(id);
}
function renderCopyLinkPicker(){
  const root=$('copy-link-options');if(!root)return;
  $('copy-linked-count').textContent=copyLinkedDraft.length;root.replaceChildren();
  const query=($('copy-link-search').value||'').trim().toLocaleLowerCase();
  const candidates=items.filter(item=>(item.title||'제목 없음').toLocaleLowerCase().includes(query));
  const missing=copyLinkedDraft.filter(id=>!items.some(item=>item.id===id));
  [...candidates,...missing.map(id=>({id,title:'삭제된 콘텐츠'}))].forEach(item=>{
    const label=document.createElement('label');const checkbox=document.createElement('input');
    checkbox.type='checkbox';checkbox.checked=copyLinkedDraft.includes(item.id);
    checkbox.addEventListener('change',()=>{
      copyLinkedDraft=checkbox.checked?[...new Set([...copyLinkedDraft,item.id])]:copyLinkedDraft.filter(id=>id!==item.id);
      $('copy-linked-count').textContent=copyLinkedDraft.length;
    });
    const title=document.createElement('span');title.textContent=item.title||'제목 없음';label.append(checkbox,title);root.append(label);
  });
  if(!root.children.length){const empty=document.createElement('p');empty.textContent='콘텐츠가 없습니다.';root.append(empty);}
}
