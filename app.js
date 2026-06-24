// 1. 공백 및 특수기호를 제외한 순수 글자수 계산 함수
const calculateNovelLength = (text) => {
    if (!text) return 0;
    return text.replace(/(<([^>]+)>)/ig, "").replace(/( |\.|,|\n|\t|\r|!|\?|'|"|&nbsp;)/ig, "").replace(/^\s+|\s+$/g, "").replace(/&lrm;|\u200E/gi, "").length;
};

// 2. Router Setup
const createRouter = (routes, mode = 'history') => {
    const getPath = () => mode === 'hash' ? window.location.hash.slice(1) || '/' : window.location.pathname || '/';
    const routerState = el.state({ path: getPath(), params: {}, wildcard: '' });
    
    const compiledRoutes = Object.entries(routes).map(([path, component]) => {
        const paramNames = [];
        const regexPath = path.replace(/:([^/]+)/g, (_, name) => (paramNames.push(name), '([^/]+)')).replace(/\*/g, () => (paramNames.push('_wildcard'), '(.*)'));
        return { regex: new RegExp(`^${regexPath}$`), paramNames, component };
    });

    const matchRoute = (path) => {
        for (const route of compiledRoutes) {
            const match = path.match(route.regex);
            if (match) {
                const params = {};
                let wildcard = '';
                route.paramNames.forEach((name, index) => {
                    if (name === '_wildcard') wildcard = match[index + 1];
                    else params[name] = match[index + 1];
                });
                return { component: route.component, params, wildcard };
            }
        }
        return null;
    };

    const update = () => {
        const path = getPath();
        const matched = matchRoute(path);
        routerState.value = matched ? { path, params: matched.params, wildcard: matched.wildcard } : { is404: true };
    };

    window.addEventListener('popstate', update);
    window.addEventListener('hashchange', update);
    update();

    const push = (path) => {
        if (mode === 'hash') window.location.hash = path;
        else { window.history.pushState({}, '', path); update(); }
    };

    const RouterView = () => el('div', { states: [routerState] })(() => {
        const matched = matchRoute(routerState.value.path);
        return matched ? matched.component(routerState.value.params, routerState.value.wildcard) : routes['*']();
    });

    return { RouterView, push, state: routerState };
};

// 3. Storage & Global States
const Storage = {
    key: 'blog_data',
    catKey: 'blog_categories',
    load() { return JSON.parse(localStorage.getItem(this.key) || '[]'); },
    save(data) { localStorage.setItem(this.key, JSON.stringify(data)); },
    loadCategories() { 
        const saved = localStorage.getItem(this.catKey);
        return saved ? JSON.parse(saved) : ['일반']; 
    },
    saveCategories(data) { localStorage.setItem(this.catKey, JSON.stringify(data)); }
};

const posts = el.state(Storage.load());
const categoryList = el.state(Storage.loadCategories()); // 카테고리 전역 상태 추가

const modalStore = {
    isOpen: el.state(false),
    config: el.state({ title: '', message: '', onConfirm: null, confirmText: '확인', type: 'default' }),
    open(config) {
        this.config.value = { confirmText: '확인', type: 'default', ...config };
        this.isOpen.value = true;
    },
    close() { this.isOpen.value = false; }
};

const ThemeStore = {
    load() { return localStorage.getItem('blog_bg') || '#f8fafc'; },
    save(color) { localStorage.setItem('blog_bg', color); document.documentElement.style.setProperty('--bg', color); },
    init() { document.documentElement.style.setProperty('--bg', this.load()); }
};
ThemeStore.init();

// 4. 공통 모달 및 설정 모달 (카테고리 관리 기능 추가)
const SettingsModal = () => {
    const isOpen = el.state(false);
    const bgColor = el.state(ThemeStore.load());
    const newCatInput = el.state('');
    const newCatRef = el.ref();

    window.openSettings = () => { 
        isOpen.value = true; 
        bgColor.value = ThemeStore.load(); 
        newCatInput.value = '';
    };

    const applySettings = () => { 
        ThemeStore.save(bgColor.value); 
        isOpen.value = false; 
    };

    const addCategory = () => {
        const cat = newCatInput.value.trim();
        if(!cat) return;
        if(categoryList.value.includes(cat)) {
            modalStore.open({ title: '안내', message: '이미 존재하는 카테고리입니다.' });
            return;
        }
        categoryList.value = [...categoryList.value, cat];
        Storage.saveCategories(categoryList.value);
        
        newCatInput.value = ''; // 상태 비우기
        if (newCatRef.element) newCatRef.element.value = ''; // 실제 화면의 인풋 비우기
    };

    const deleteCategory = (cat) => {
        modalStore.open({
            title: '카테고리 삭제',
            message: `'${cat}' 카테고리를 삭제하시겠습니까?\n(기존 작성된 글의 카테고리는 유지됩니다)`,
            type: 'danger',
            confirmText: '삭제',
            onConfirm: () => {
                categoryList.value = categoryList.value.filter(c => c !== cat);
                Storage.saveCategories(categoryList.value);
            }
        });
    };

    return el('div', { states: [isOpen] })(() => {
        if (!isOpen.value) return el('span', { style: 'display:none' })();
        return el('div', { 
            class: 'modal-overlay', 
            on: { click: (e) => { if(e.target.className === 'modal-overlay') isOpen.value = false; } } 
        })(
            el('div', { class: 'modal-content', style: 'max-width: 480px;' })(
                el('h3', { class: 'modal-title' })('블로그 설정'),
                
                // 배경 설정
                el('div', { style: 'text-align: left; margin: 1.5rem 0;' })(
                    el('label', { style: 'display:block; margin-bottom: 0.5rem; font-weight: 600;' })('배경 색상 변경'),
                    el('input', { type: 'color', value: bgColor.value, on: { input: e => bgColor.value = e.target.value }, style: 'width: 100%; height: 50px; border: none; border-radius: 8px; cursor: pointer;' })
                ),

                // 카테고리 관리
                el('div', { style: 'text-align: left; margin: 1.5rem 0; padding-top: 1.5rem; border-top: 1px solid var(--border);', states: [categoryList] })(() => 
                    el('div')(
                        el('label', { style: 'display:block; margin-bottom: 0.5rem; font-weight: 600;' })('카테고리 관리'),
                        el('div', { style: 'display: flex; gap: 8px; margin-bottom: 12px;' })(
                            el('input', { 
                                ref: newCatRef, // 생성한 ref 연결
                                class: 'input', 
                                style: 'margin: 0; flex: 1; padding: 0.7rem;', 
                                placeholder: '새 카테고리 이름', 
                                value: newCatInput.value, 
                                on: { 
                                    input: e => newCatInput.value = e.target.value,
                                    keyup: (e) => { if (e.key === 'Enter') addCategory(); } // 엔터키 누르면 추가
                                } 
                            }),
                            el('button', { class: 'btn btn-primary', style: 'padding: 0.7rem 1.2rem;', on: { click: addCategory } })('추가')
                        ),
                        el('div', { style: 'display: flex; flex-wrap: wrap; gap: 8px;' })(
                            ...categoryList.value.map(cat => 
                                el('span', { style: 'background: var(--bg); padding: 6px 12px; border-radius: 20px; font-size: 0.9rem; border: 1px solid var(--border); display: flex; align-items: center; gap: 8px;' })(
                                    cat,
                                    el('button', { style: 'background: none; border: none; color: #ef4444; cursor: pointer; font-weight: bold; padding: 0; font-size: 1.1rem; line-height: 1;', on: { click: () => deleteCategory(cat) } })('×')
                                )
                            )
                        )
                    )
                ),

                el('div', { class: 'modal-actions', style: 'margin-top: 2rem;' })(
                    el('button', { class: 'modal-btn btn-cancel', on: { click: () => isOpen.value = false } })('취소'),
                    el('button', { class: 'modal-btn btn-primary-action', on: { click: applySettings } })('적용')
                )
            )
        );
    });
};

// 기존 함수를 유지하되, 렌더링 트리거 범위를 최소화
const CustomModal = () => el('div', { 
    // 부모 App이 아닌, 모달 자체가 변경을 감지함
    states: [modalStore.isOpen] 
})(() => {
    if (!modalStore.isOpen.value) return el('span', { style: 'display:none' })();
    
    const cfg = modalStore.config.value;
    return el('div', { 
        class: 'modal-overlay',
        style: 'z-index: 9999; animation: fadeIn 0.2s ease-out;', // CSS 애니메이션 적용
        on: { click: (e) => { if (e.target.className.includes('modal-overlay')) modalStore.close(); } } 
    })(
        el('div', { class: 'modal-content' })(
            el('h3', { class: 'modal-title' })(cfg.title || '알림'),
            el('p', { class: 'modal-message' })(cfg.message),
            el('div', { class: 'modal-actions' })(
                el('button', { class: 'modal-btn btn-cancel', on: { click: () => modalStore.close() } })('취소'),
                el('button', {
                    class: cfg.type === 'danger' ? 'modal-btn btn-danger-action' : 'modal-btn btn-primary-action',
                    on: { click: () => { if (cfg.onConfirm) cfg.onConfirm(); modalStore.close(); } }
                })(cfg.confirmText || '확인')
            )
        )
    );
});

// 5. 공통 게시판 리스트 컴포넌트
const BoardList = () => {
    const currentCat = el.state('전체');
    const tabRef = el.ref(); // DOM 요소 접근용

    // 1. 드래그 스크롤 로직 (이 함수는 그대로 두세요)
    const setupDragScroll = (el) => {
        if (!el) return;
        
        let isDown = false;
        let startX, scrollLeft;
        let startMouseX;
        let isDragging = false; // 드래그 여부 추적

        el.addEventListener('mousedown', (e) => {
            isDown = true;
            isDragging = false; // 새로 누를 때마다 초기화
            startMouseX = e.pageX;
            startX = e.pageX - el.offsetLeft;
            scrollLeft = el.scrollLeft;
        });

        el.addEventListener('mouseleave', () => { isDown = false; });
        el.addEventListener('mouseup', () => { isDown = false; });

        el.addEventListener('mousemove', (e) => {
            if (!isDown) return;
            
            // 이동 거리가 5px를 넘으면 드래그로 간주
            if (Math.abs(e.pageX - startMouseX) > 5) {
                isDragging = true;
            }
            
            e.preventDefault();
            const x = e.pageX - el.offsetLeft;
            el.scrollLeft = scrollLeft - (x - startX) * 1.5;
        });

        // 탭 버튼의 클릭 이벤트를 캡처하여 드래그 중이었다면 차단
        el.addEventListener('click', (e) => {
            if (isDragging) {
                e.preventDefault();
                e.stopPropagation();
                isDragging = false; // 초기화
            }
        }, true); // 캡처링 단계에서 실행
    };

    // 2. 중요: 렌더링 완료 후 이벤트를 거는 가장 확실한 방법 (setTimeout 활용)
    // BoardList가 실행될 때마다 한 번만 이벤트를 붙이도록 합니다.
    setTimeout(() => {
        if (tabRef.element) {
            setupDragScroll(tabRef.element);
        }
    }, 100);

    return el('div')(
        el('div', { 
            ref: tabRef, // 3. 여기 Ref 연결
            class: 'category-tabs', 
            style: 'display: flex; gap: 8px; overflow-x: auto; padding-bottom: 10px; cursor: grab; scrollbar-width: none;',
            states: [currentCat, categoryList] 
        })(() => {
            const tabs = ['전체', ...categoryList.value];
            return tabs.map(c => el('button', {
                class: () => currentCat.value === c ? 'tab-btn active' : 'tab-btn',
                style: 'white-space: nowrap;',
                on: { click: () => currentCat.value = c }
            })(c));
        }),
        el('div', { class: 'board-list', states: [posts, currentCat] })(() => {
            const filtered = currentCat.value === '전체' ? posts.value : posts.value.filter(p => p.category === currentCat.value);
            if (filtered.length === 0) return el('div', { style: 'text-align: center; padding: 3rem; color: var(--muted);' })('등록된 게시글이 없습니다.');
            
            // 고정글과 일반글을 분리하여 고정글을 항상 위로 올림
            const pinned = filtered.filter(p => p.isPinned);
            const normal = filtered.filter(p => !p.isPinned);
            const displayPosts = [...pinned, ...normal];
            
            return displayPosts.map(post => el('div', { 
                class: 'board-item', 
                on: { 
                    click: () => { 
                        router.push(`/post/${post.id}`);
                        window.scrollTo(0, 0); 
                    } 
                } 
            })(
                el('div', { style: 'display: flex; align-items: center; gap: 8px; flex-wrap: wrap;' })(
                    // 고정된 글일 경우에만 뱃지 렌더링
                    ...(post.isPinned ? [el('span', { style: 'background: #ef4444; color: white; padding: 2px 8px; border-radius: 4px; font-size: 0.75rem; font-weight: bold;' })('📌 고정')] : []),
                    el('span', { class: 'category-badge', style: 'margin: 0;' })(`[${post.category || '일반'}]`),
                    el('span', { style: 'font-weight: 600;' })(post.title),
                    ...(post.comments && post.comments.length > 0 ? [el('span', { style: 'color:var(--primary); font-size:0.85rem; font-weight:bold;' })(`[${post.comments.length}]`)] : [])
                ),
                el('span', { style: 'color: var(--muted); font-size: 0.85rem;' })(post.date)
            ));
        })
    );
};

// 6. 푸터 컴포넌트 추가
const Footer = () => el('footer', { 
    style: 'text-align: center; padding: 4rem 1rem 2rem 1rem; margin-top: 4rem; border-top: 1px solid var(--border); color: var(--muted);' 
})(
    el('div', { style: 'font-weight: 600; margin-bottom: 0.5rem;' })('나만의 작은 블로그'),
    el('div', { style: 'font-size: 0.85rem;' })('© 2026 Powered by elice-web.js. All rights reserved.')
);

// 7. Views
const HomeView = () => el('div', { class: 'fade-in' })(
    el('div', { 
        // flex-wrap과 gap을 추가해 좁은 화면에서 자연스럽게 줄바꿈되도록 처리
        style: 'display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 15px; margin-bottom: 2rem;' 
    })(
        // clamp()를 사용해 모바일에서는 1.5rem, PC에서는 2rem으로 폰트 크기 자동 조절
        el('h1', { style: 'margin: 0; font-size: clamp(1.5rem, 5vw, 2rem); word-break: keep-all;' })('나만의 작은 블로그'),
        
        el('div', { style: 'display: flex; gap: 8px; flex-wrap: wrap;' })(
            // 모바일 환경을 고려해 버튼의 padding과 font-size를 살짝 슬림하게 조정
            el('button', { 
                class: 'btn', 
                style: 'background: transparent; border: 1px solid var(--border); padding: 0.6rem 1rem; font-size: 0.95rem;', 
                on: { click: () => window.openSettings() } 
            })('⚙️ 블로그 설정'),
            el('button', { 
                class: 'btn btn-primary', 
                style: 'padding: 0.6rem 1rem; font-size: 0.95rem;',
                on: { click: () => router.push('/write') } 
            })('✏️ 글쓰기')
        )
    ),
    BoardList()
);

const WriteView = () => {
    const title = el.state('');
    const content = el.state('');
    const category = el.state(categoryList.value.length > 0 ? categoryList.value[0] : '일반');
    const isPinned = el.state(false);
    const charCount = el.state(0);

    const savePost = () => {
        if (!title.value.trim() || !content.value.trim()) {
            modalStore.open({ title: '안내', message: '제목과 내용을 모두 입력해주세요.' });
            return;
        }
        const newPost = {
            id: Date.now().toString(),
            title: title.value,
            content: content.value,
            category: category.value,
            isPinned: isPinned.value,
            comments: [],
            date: new Date().toLocaleString()
        };
        posts.value = [newPost, ...posts.value];
        Storage.save(posts.value);
        
        // 글 등록 완료 후 라우터 이동 대신 뒤로 가기
        history.back(); 
    };

    return el('div', { class: 'fade-in' })(
        // 상단 링크도 뒤로 가기로 변경
        el('button', { class: 'back-link', on: { click: () => history.back() } })('← 뒤로 가기'),
        el('h2', { style: 'margin-bottom: 1.5rem;' })('새 게시글 작성'),
        
        el('div', { style: 'display: flex; align-items: center; gap: 15px; margin-bottom: 1rem;' })(
            el('select', { class: 'input', style: 'margin: 0; width: 150px;', on: { change: e => category.value = e.target.value } })(
                ...categoryList.value.map(cat => {
                    const optionAttrs = { value: cat };
                    if (cat === category.value) optionAttrs.selected = 'selected';
                    return el('option', optionAttrs)(cat);
                })
            ),
            el('div', { style: 'display: flex; align-items: center; gap: 6px;' })(
                el('input', { type: 'checkbox', id: 'write-pin', on: { change: e => isPinned.value = e.target.checked } })(),
                el('label', { for: 'write-pin', style: 'cursor: pointer; font-size: 0.95rem; font-weight: 600;' })('📌 상단에 고정하기')
            )
        ),
        
        el('input', { class: 'input', placeholder: '제목을 입력하세요', on: { input: e => title.value = e.target.value } })(),
        el('textarea', { class: 'input content-area', placeholder: '본문을 입력하세요...', on: { input: e => { content.value = e.target.value; charCount.value = calculateNovelLength(e.target.value); } } })(),
        el('div', { style: 'text-align: right; color: var(--muted); margin-bottom: 1rem;', states: [charCount] })(() => `공백 제외 글자 수: ${charCount.value}자`),
        
        el('div', { class: 'flex-between' })(
            // 취소 버튼도 뒤로 가기로 변경
            el('button', { class: 'btn btn-cancel', on: { click: () => history.back() } })('취소'),
            el('button', { class: 'btn btn-primary', on: { click: savePost } })('등록하기')
        )
    );
};

const DetailView = (params) => el('div', { states: [posts], class: 'fade-in' })(() => {
    const id = params.id;
    const postIndex = posts.value.findIndex(p => p.id === id);
    const post = posts.value[postIndex];

    // NotFoundView와 동일한 스타일을 적용하고 텍스트만 상황에 맞게 변경
    if (!post) return el('div', { style: 'text-align: center; padding: 5rem 0;', class: 'fade-in' })(
        el('h1', { style: 'font-size: 3rem; margin-bottom: 1rem; margin-top: 0;' })('404'), 
        el('p', { style: 'margin-bottom: 2rem;' })('삭제되었거나 존재하지 않는 게시글입니다.'),
        el('button', { class: 'btn btn-primary', on: { click: () => router.push('/') } })('채널 목록으로')
    );

    const newComment = el.state('');
    const editingCmtId = el.state(null);
    const editCmtText = el.state('');

    const forceUpdate = () => {
        Storage.save(posts.value);
        posts.value = [...posts.value];
    };

    const addComment = () => {
        if(!newComment.value.trim()) {
            modalStore.open({ title: '안내', message: '댓글 내용을 입력해주세요.' });
            return;
        }
        post.comments = post.comments || [];
        post.comments.push({ id: Date.now().toString(), text: newComment.value, date: new Date().toLocaleString() });
        forceUpdate();
        newComment.value = '';
    };

    return el('div')(
        el('button', { class: 'back-link', on: { click: () => router.push('/') } })('← 글 목록으로'),
        
        el('div', { 
            class: 'detail-header title-row',
            // 전체 래퍼에 flex-wrap 추가하여 좁은 화면에서 버튼 그룹이 아래로 떨어지게 유도
            style: 'display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 15px; margin-bottom: 2rem;'
        })(
            // 1. 좌측 텍스트 영역 (카테고리 + 제목)
            // flex: 1을 주어 남는 공간을 차지하게 하고, 너무 좁아지면(min-width) 줄바꿈 발생
            el('div', { style: 'flex: 1; min-width: 250px;' })(
                el('div', { style: 'display: flex; align-items: center; gap: 8px; margin-bottom: 0.5rem; flex-wrap: wrap;' })(
                    ...(post.isPinned ? [el('span', { style: 'background: #ef4444; color: white; padding: 2px 8px; border-radius: 4px; font-size: 0.8rem; font-weight: bold;' })('📌 고정')] : []),
                    el('span', { style: 'color: var(--primary); font-weight: bold;' })(`[${post.category || '일반'}]`)
                ),
                // clamp를 이용해 제목 폰트 크기 자동 조절 (모바일 1.4rem ~ PC 1.8rem)
                el('h1', { class: 'post-title', style: 'margin-top: 0; font-size: clamp(1.4rem, 5vw, 1.8rem); word-break: keep-all;' })(post.title)
            ),
            
            // 2. 우측 버튼 영역
            // 버튼들이 많으므로 flex-wrap을 주고 패딩과 폰트 크기를 모바일에 맞게 약간 슬림하게 조정
            el('div', { class: 'action-group', style: 'display: flex; gap: 8px; align-items: center; flex-wrap: wrap;' })(
                el('button', { 
                    class: 'edit-trigger', 
                    style: 'background: transparent; border: 1px solid var(--border); padding: 0.5rem 0.8rem; font-size: 0.9rem;',
                    on: { 
                        click: () => {
                            post.isPinned = !post.isPinned; 
                            forceUpdate(); 
                        } 
                    } 
                })(post.isPinned ? '📌 고정 취소' : '📌 고정 하기'),

                el('button', { 
                    class: 'edit-trigger', 
                    style: 'padding: 0.5rem 0.8rem; font-size: 0.9rem;', 
                    on: { click: () => router.push(`/edit/${params.id}`) } 
                })('수정'),
                
                el('button', { 
                    class: 'delete-trigger', 
                    style: 'padding: 0.5rem 0.8rem; font-size: 0.9rem;', 
                    on: { 
                        click: () => {
                            modalStore.open({
                                title: '게시글 삭제', message: '이 게시글을 정말로 삭제하시겠습니까?', confirmText: '삭제', type: 'danger',
                                onConfirm: () => {
                                    posts.value = posts.value.filter(p => p.id !== params.id);
                                    Storage.save(posts.value);
                                    router.push('/');
                                }
                            });
                        } 
                    }
                })('삭제')
            )
        ),
        
        // 날짜와 공백 제외 글자 수를 함께 배치
        el('div', { class: 'flex-between', style: 'margin-bottom: 2rem;' })(
            el('span', { class: 'post-date', style: 'margin-bottom: 0;' })(post.date),
            el('span', { style: 'color: var(--muted); font-size: 0.9rem;' })(`공백 제외 글자 수: ${calculateNovelLength(post.content)}자`)
        ),

        el('div', { style: 'font-size: 1.1rem; line-height: 2.0; white-space: pre-wrap; margin-bottom: 4rem;' })(post.content),
        
        // 기존 padding: 2rem 에서 clamp(1rem, 4vw, 2rem) 으로 변경하여 모바일 좌우 여백 확보
        el('div', { class: 'comments-section', style: 'background: #f8fafc; padding: clamp(1rem, 4vw, 2rem); border-radius: 16px; margin-bottom: 3rem;' })(
            el('h3', { style: 'margin-top: 0; margin-bottom: 1rem;' })(`댓글 (${post.comments?.length || 0})`),
            
            // flex-wrap을 추가해 극단적으로 좁은 화면에서는 등록 버튼이 입력창 아래로 밀리게 하여 공간 확보
            el('div', { style: 'display: flex; gap: 10px; margin-bottom: 2rem; align-items: flex-start; flex-wrap: wrap;' })(
                el('textarea', { 
                    class: 'input', 
                    style: 'margin: 0; flex: 1 1 200px; border-radius: 10px; min-height: 80px; resize: vertical; font-family: inherit;', 
                    placeholder: '댓글을 남겨주세요...', 
                    on: { input: e => newComment.value = e.target.value } 
                })(() => newComment.value),
                el('button', { 
                    class: 'btn btn-primary', 
                    style: 'height: auto; padding: 1rem 1.5rem; white-space: nowrap;', 
                    on: { click: addComment } 
                })('등록')
            ),

            el('div', { states: [editingCmtId] })(() => 
                (post.comments || []).map(cmt => el('div', { class: 'comment-item' })(
                    editingCmtId.value === cmt.id ? 
                        el('div')(
                            el('textarea', { 
                                class: 'input', 
                                style: 'margin-bottom:10px; padding: 0.8rem; width: 100%; box-sizing: border-box; min-height: 80px; resize: vertical; font-family: inherit;', 
                                on: { input: e => editCmtText.value = e.target.value } 
                            })(editCmtText.value),
                            el('div', { style: 'display:flex; justify-content: flex-end; gap: 6px;' })(
                                el('button', { class: 'btn btn-cancel', style:'padding: 0.5rem 1rem;', on: { click: () => editingCmtId.value = null } })('취소'),
                                el('button', { class: 'btn btn-primary', style:'padding: 0.5rem 1rem;', on: { 
                                    click: () => {
                                        if(!editCmtText.value.trim()) return;
                                        cmt.text = editCmtText.value;
                                        editingCmtId.value = null;
                                        forceUpdate();
                                    }
                                }})('저장')
                            )
                        )
                    : 
                        el('div')(
                            el('div', { style: 'margin-bottom: 0.8rem; font-size: 0.95rem; white-space:pre-wrap; color: var(--text);' })(cmt.text),
                            el('div', { class: 'flex-between' })(
                                el('small', { style: 'color: var(--muted);' })(cmt.date),
                                el('div', { style: 'display:flex; gap:4px;' })(
                                    el('button', { class: 'comment-action-btn comment-edit-btn', on: { click: () => { editCmtText.value = cmt.text; editingCmtId.value = cmt.id; } } })('수정'),
                                    el('button', { class: 'comment-action-btn comment-delete-btn', on: { click: () => {
                                        modalStore.open({
                                            title: '댓글 삭제', message: '댓글을 삭제하시겠습니까?', type: 'danger', confirmText: '삭제',
                                            onConfirm: () => {
                                                post.comments = post.comments.filter(c => c.id !== cmt.id);
                                                forceUpdate();
                                            }
                                        });
                                    }}})('삭제')
                                )
                            )
                        )
                ))
            )
        ),

        el('h3', { style: 'margin-bottom: 1rem; border-top: 2px solid var(--text); padding-top: 2rem;' })('블로그 전체 글'),
        BoardList()
    );
});

const EditView = (params) => {
    const postIndex = posts.value.findIndex(p => p.id === params.id);
    if (postIndex === -1) return NotFoundView();
    const post = posts.value[postIndex];
    
    const titleRef = el.ref();
    const contentRef = el.ref();
    const categoryRef = el.ref();
    const isPinnedRef = el.ref(); // 고정 체크박스 ref 추가
    
    const charCount = el.state(calculateNovelLength(post.content));

    // checked 속성을 조건부로 부여하여 렌더링 충돌 방지
    const pinCheckboxAttrs = { type: 'checkbox', id: 'edit-pin', ref: isPinnedRef };
    if (post.isPinned) pinCheckboxAttrs.checked = 'checked';

    return el('div', { class: 'fade-in' })(
        el('button', { class: 'back-link', on: { click: () => history.back() } })('← 뒤로'),
        el('h2', { style: 'margin-bottom: 2rem;' })('게시글 수정'),
        
        el('div', { style: 'display: flex; align-items: center; gap: 15px; margin-bottom: 1rem;' })(
            el('select', { ref: categoryRef, class: 'input', style: 'margin: 0; width: 150px;' })(
                ...categoryList.value.map(cat => {
                    const optionAttrs = { value: cat };
                    if (cat === post.category) optionAttrs.selected = 'selected';
                    return el('option', optionAttrs)(cat);
                })
            ),
            el('div', { style: 'display: flex; align-items: center; gap: 6px;' })(
                el('input', pinCheckboxAttrs)(),
                el('label', { for: 'edit-pin', style: 'cursor: pointer; font-size: 0.95rem; font-weight: 600;' })('📌 상단에 고정하기')
            )
        ),
        
        el('input', { ref: titleRef, class: 'input', placeholder: '제목을 입력하세요', value: post.title })(),
        
        el('textarea', { 
            ref: contentRef, 
            class: 'input content-area', 
            placeholder: '내용을 적어보세요...',
            on: { input: (e) => charCount.value = calculateNovelLength(e.target.value) }
        })(document.createTextNode(post.content)),
        
        el('div', { style: 'text-align: right; color: var(--muted); margin-bottom: 1rem;', states: [charCount] })(() => `공백 제외 글자 수: ${charCount.value}자`),
        
        el('div', { style: 'display:flex; gap:12px; justify-content: flex-end;' })(
            el('button', { class: 'btn btn-cancel', on: { click: () => history.back() } })('취소'),
            el('button', { class: 'btn btn-primary', on: { click: () => {
                const title = titleRef.element.value.trim();
                const content = contentRef.element.value.trim();
                const category = categoryRef.element.value;
                const isPinned = isPinnedRef.element.checked; // 상태 읽기

                if (!title || !content) {
                    modalStore.open({ title: '안내', message: '제목과 내용을 모두 입력해주세요.' });
                    return;
                }
                const newPosts = [...posts.value];
                newPosts[postIndex] = { ...post, title, content, category, isPinned }; // 저장
                posts.value = newPosts;
                Storage.save(posts.value);
                history.back(); 
            }}})('수정완료')
        )
    );
};

const NotFoundView = () => el('div', { style: 'text-align: center; padding: 5rem 0;' })(
    el('h1')('404'), el('p')('잘못된 접근입니다.'),
    el('button', { class: 'btn btn-primary', on: { click: () => router.push('/') } })('홈으로 가기')
);

// 8. Initialize
const router = createRouter({
    '/': HomeView,
    '/write': WriteView,
    '/post/:id': DetailView,
    '/edit/:id': EditView,
    '*': NotFoundView
}, 'hash');

// 9. 스크롤 화살표 컴포넌트 (합쳐지는 애니메이션 적용)
const ScrollButtons = () => {
    const containerRef = el.ref();
    const upRef = el.ref();
    const downRef = el.ref();

    const checkScroll = () => {
        const container = containerRef.element;
        const upBtn = upRef.element;
        const downBtn = downRef.element;
        if (!upBtn || !downBtn || !container) return;

        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        const scrollHeight = document.documentElement.scrollHeight;
        const clientHeight = document.documentElement.clientHeight;

        // 스크롤이 아예 없는 페이지면 전체 컨테이너를 숨김
        if (scrollHeight <= clientHeight + 10) {
            container.style.display = 'none';
            return;
        } else {
            container.style.display = 'block';
        }

        const isTop = scrollTop <= 10;
        const isBottom = Math.ceil(scrollTop + clientHeight) >= scrollHeight - 20;

        // 위 화살표 애니메이션 제어 (숨겨질 때 아래 화살표 위치로 52px 이동하며 투명해짐)
        if (isTop) {
            upBtn.style.transform = 'translateY(52px) scale(0.8)';
            upBtn.style.opacity = '0';
            upBtn.style.pointerEvents = 'none'; // 투명해졌을 때 클릭 방지
        } else {
            upBtn.style.transform = 'translateY(0) scale(1)';
            upBtn.style.opacity = '1';
            upBtn.style.pointerEvents = 'auto';
        }

        // 아래 화살표 애니메이션 제어 (숨겨질 때 위 화살표 위치로 -52px 이동하며 투명해짐)
        if (isBottom) {
            downBtn.style.transform = 'translateY(-52px) scale(0.8)';
            downBtn.style.opacity = '0';
            downBtn.style.pointerEvents = 'none';
        } else {
            downBtn.style.transform = 'translateY(0) scale(1)';
            downBtn.style.opacity = '1';
            downBtn.style.pointerEvents = 'auto';
        }
    };

    window.addEventListener('scroll', checkScroll, { passive: true });
    window.addEventListener('resize', checkScroll);
    
    setTimeout(() => {
        const observer = new MutationObserver(checkScroll);
        observer.observe(document.body, { childList: true, subtree: true, characterData: true });
        checkScroll();
    }, 100);

    // 공통 버튼 스타일 (색상을 var(--text)로 지정하여 화살표가 테마에 맞게 칠해지도록 함)
    const btnStyle = 'position: absolute; width: 44px; height: 44px; border-radius: 50%; padding: 0; display: flex; justify-content: center; align-items: center; background: var(--card); border: 1px solid var(--border); box-shadow: 0 4px 10px rgba(0,0,0,0.15); color: var(--muted); cursor: pointer; transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);';

    return el('div', { 
        ref: containerRef,
        style: 'position: fixed; bottom: 20px; right: 20px; width: 44px; height: 96px; z-index: 9900; display: none;' 
    })(
        el('button', { 
            ref: upRef,
            class: 'btn', 
            style: `${btnStyle} top: 0; left: 0;`, 
            on: { 
                click: () => window.scrollTo({ top: 0, behavior: 'smooth' }),
                mouseenter: (e) => e.currentTarget.style.color = 'var(--text)',
                mouseleave: (e) => e.currentTarget.style.color = 'var(--muted)'
            }
        })(
            // CSS로 직접 그린 깔끔한 위쪽 쉐브론 화살표
            el('div', { 
                style: 'width: 12px; height: 12px; border-top: 2.5px solid currentColor; border-left: 2.5px solid currentColor; transform: translateY(3px) rotate(45deg); border-radius: 1px;' 
            })()
        ),
        el('button', { 
            ref: downRef,
            class: 'btn', 
            style: `${btnStyle} bottom: 0; left: 0;`, 
            on: { 
                click: () => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' }),
                mouseenter: (e) => e.currentTarget.style.color = 'var(--text)',
                mouseleave: (e) => e.currentTarget.style.color = 'var(--muted)'
            }
        })(
            // CSS로 직접 그린 깔끔한 아래쪽 쉐브론 화살표
            el('div', { 
                style: 'width: 12px; height: 12px; border-bottom: 2.5px solid currentColor; border-right: 2.5px solid currentColor; transform: translateY(-3px) rotate(45deg); border-radius: 1px;' 
            })()
        )
    );
};

const App = () => el('div', { class: 'container', style: 'display: flex; flex-direction: column; min-height: 100vh;' })(
    el('div', { style: 'flex: 1;' })( // 본문 컨텐츠가 뷰포트를 채우도록 래핑
        router.RouterView(), 
        SettingsModal(),
        CustomModal(),
        ScrollButtons()    
    ),
    Footer()
);

App().render(document.getElementById('app'));
