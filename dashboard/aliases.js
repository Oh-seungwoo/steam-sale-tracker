// aliases.js - 한글 음차 및 줄임말 검색을 위한 한글-영문 게임명 별칭 사전 모듈

(function initGameSearchAliases(global) {
  // 키: 공백·특수문자를 제거한 소문자 한글 별칭
  // 값: 매칭할 영문(또는 한국어) 게임명 키워드 배열
  const KOREAN_TO_ENGLISH_ALIASES = {
    '프래그마타': ['pragmata'],
    '좀보이드': ['project zomboid'],
    '프로젝트좀보이드': ['project zomboid'],
    '레데리': ['red dead redemption'],
    '레드데드리뎀션': ['red dead redemption'],
    '레데리2': ['red dead redemption 2'],
    '레드데드리뎀션2': ['red dead redemption 2'],
    '싸펑': ['cyberpunk 2077'],
    '사펑': ['cyberpunk 2077'],
    '사이버펑크': ['cyberpunk 2077'],
    '팬텀리버티': ['phantom liberty'],
    '할로우나이트': ['hollow knight'],
    '할나': ['hollow knight'],
    '실크송': ['silksong', 'hollow knight: silksong'],
    '그타': ['grand theft auto'],
    '그타5': ['grand theft auto v'],
    '지티에이': ['grand theft auto'],
    '엘든링': ['elden ring'],
    '발더스': ["baldur's gate"],
    '발더스게이트': ["baldur's gate"],
    '발게3': ["baldur's gate 3"],
    '몬헌': ['monster hunter'],
    '몬스터헌터': ['monster hunter'],
    '몬헌와일즈': ['monster hunter wilds'],
    '몬헌월드': ['monster hunter: world'],
    '몬헌라이즈': ['monster hunter rise'],
    '위쳐': ['the witcher'],
    '더위쳐': ['the witcher'],
    '위쳐3': ['the witcher 3'],
    '스카이림': ['skyrim'],
    '엘더스크롤': ['the elder scrolls'],
    '폴아웃': ['fallout'],
    '스타듀밸리': ['stardew valley'],
    '스듀': ['stardew valley'],
    '문명': ['civilization'],
    '문명6': ['civilization vi'],
    '문명7': ['civilization vii'],
    '테라리아': ['terraria'],
    '러스트': ['rust'],
    '데이즈': ['dayz'],
    '아크': ['ark: survival'],
    '팰월드': ['palworld'],
    '팔월드': ['palworld'],
    '헬다이버즈': ['helldivers'],
    '헬다2': ['helldivers 2'],
    '리썰컴퍼니': ['lethal company'],
    '리썰': ['lethal company'],
    '슬레이더스파이어': ['slay the spire'],
    '슬더스': ['slay the spire'],
    '하데스': ['hades'],
    '데이브더다이버': ['dave the diver'],
    '데이브': ['dave the diver'],
    '산나비': ['sannabi'],
    'p의거짓': ['lies of p'],
    '피의거짓': ['lies of p'],
    '스텔라블레이드': ['stellar blade'],
    '검은신화오공': ['black myth: wukong'],
    '오공': ['black myth: wukong'],
    '호그와트': ['hogwarts legacy'],
    '호그와트레거시': ['hogwarts legacy'],
    '바이오하자드': ['resident evil'],
    '바하': ['resident evil'],
    '다크소울': ['dark souls'],
    '세키로': ['sekiro'],
    '아머드코어': ['armored core'],
    '철권': ['tekken'],
    '철권8': ['tekken 8'],
    '스트리트파이터': ['street fighter'],
    '스파6': ['street fighter 6'],
    '에이펙스': ['apex legends'],
    '배그': ['pubg'],
    '배틀그라운드': ['pubg'],
    '카스': ['counter-strike'],
    '카운터스트라이크': ['counter-strike'],
    '도타': ['dota 2'],
    '도타2': ['dota 2'],
    '팀포': ['team fortress'],
    '팀포트리스': ['team fortress'],
    '포탈': ['portal'],
    '포탈2': ['portal 2'],
    '하프라이프': ['half-life'],
    '레포데': ['left 4 dead'],
    '레프트4데드': ['left 4 dead'],
    '디트로이트': ['detroit: become human'],
    '갓오브워': ['god of war'],
    '스파이더맨': ['spider-man'],
    '라스트오브어스': ['the last of us'],
    '라오어': ['the last of us'],
    '고스트오브쓰시마': ['ghost of tsushima'],
    '고오쓰': ['ghost of tsushima'],
    '호라이즌': ['horizon zero dawn', 'horizon forbidden west'],
    '데스스트랜딩': ['death stranding'],
    '니어오토마타': ['nier:automata'],
    '페르소나': ['persona'],
    '페르소나5': ['persona 5'],
    '용과같이': ['like a dragon', 'yakuza'],
    '림월드': ['rimworld'],
    '팩토리오': ['factorio'],
    '새티스팩토리': ['satisfactory'],
    '산소미포함': ['oxygen not included'],
    '돈스타브': ["don't starve"],
    '굶지마': ["don't starve"],
    '프로스트펑크': ['frostpunk'],
    '시티즈': ['cities: skylines'],
    '시티즈스카이라인': ['cities: skylines'],
    '토탈워': ['total war'],
    '햄탈워': ['total war: warhammer'],
    '유로트럭': ['euro truck simulator'],
    '포르자': ['forza horizon'],
    '포르자호라이즌': ['forza horizon'],
    '에이스컴뱃': ['ace combat'],
    '노맨즈스카이': ["no man's sky"],
    '서브노티카': ['subnautica'],
    '더포레스트': ['the forest', 'sons of the forest'],
    '발헤임': ['valheim'],
    '인슈라오디드': ['enshrouded'],
    '브이라이징': ['v rising'],
    '딥락갤럭틱': ['deep rock galactic'],
    '딥락': ['deep rock galactic'],
    '페이데이': ['payday'],
    '레인보우식스': ['rainbow six'],
    '레식': ['rainbow six'],
    '데바데': ['dead by daylight'],
    '데드바이데이라이트': ['dead by daylight'],
    '파스모포비아': ['phasmophobia'],
    '잇테이크투': ['it takes two'],
    '오버쿡드': ['overcooked'],
    '휴먼폴플랫': ['human fall flat'],
    '갱비스트': ['gang beasts'],
    '파티애니멀즈': ['party animals'],
    '언더테일': ['undertale'],
    '컵헤드': ['cuphead'],
    '셀레스트': ['celeste'],
    '데드셀': ['dead cells'],
    '아이작': ['the binding of isaac'],
    '엔터더건전': ['enter the gungeon'],
    '건파이어리본': ['gunfire reborn'],
    '뱀파이어서바이버즈': ['vampire survivors'],
    '뱀서': ['vampire survivors'],
    '브로타토': ['brotato'],
    '발라트로': ['balatro']
  };

  function normalizeCompactText(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[\s:：\-_.'’·,!！?？/()[\]]+/g, '');
  }

  function expandGameSearchQuery(rawQuery) {
    const trimmed = String(rawQuery || '').trim();
    if (!trimmed) {
      return {
        original: '',
        terms: [],
        resolvedEnglishTerms: []
      };
    }

    const lowerOriginal = trimmed.toLowerCase();
    const compactInput = normalizeCompactText(trimmed);

    const allTermsSet = new Set([lowerOriginal]);
    const englishTermsSet = new Set();

    if (compactInput.length > 0) {
      allTermsSet.add(compactInput);

      for (const [aliasKey, mappedList] of Object.entries(KOREAN_TO_ENGLISH_ALIASES)) {
        const isExact = aliasKey === compactInput;
        const isPrefixMatch = compactInput.length >= 2 && (
          aliasKey.startsWith(compactInput) ||
          (aliasKey.length >= 2 && compactInput.startsWith(aliasKey))
        );

        if (isExact || isPrefixMatch) {
          for (const mapped of mappedList) {
            const lowerMapped = mapped.toLowerCase();
            allTermsSet.add(lowerMapped);
            allTermsSet.add(normalizeCompactText(lowerMapped));
            englishTermsSet.add(mapped);
          }
        }
      }
    }

    return {
      original: trimmed,
      terms: Array.from(allTermsSet),
      resolvedEnglishTerms: Array.from(englishTermsSet)
    };
  }

  global.GAME_SEARCH_HELPER = {
    aliases: KOREAN_TO_ENGLISH_ALIASES,
    normalizeCompactText,
    expandGameSearchQuery
  };
})(window);