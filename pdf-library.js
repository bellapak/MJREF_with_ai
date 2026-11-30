const PDF_FOLDER_ID = '1enXAfdgI_PEjMKf1vwV8poeIbAHkDEEB';
const PDF_API = 'https://www.googleapis.com/drive/v3/files';
const pdfDate = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeZone: 'Asia/Seoul' });
let pdfFiles = [];
let pdfView = 'blocks';
let pdfLoading = false;
let pdfUploading = false;

function pdfNode(tag, content, className) {
  const element = document.createElement(tag);
  if (content) element.textContent = content;
  if (className) element.className = className;
  return element;
}

function pdfFileTitle(file) {
  return file.name.replace(/\.pdf$/i, '');
}

function renderPdfLibrary() {
  const query = $('pdf-search').value.trim().toLocaleLowerCase('ko-KR');
  const filtered = pdfFiles.filter(file =>
    [pdfFileTitle(file), file.description || ''].some(value => value.toLocaleLowerCase('ko-KR').includes(query))
  );
  const results = $('pdf-results');
  results.replaceChildren();
  $('pdf-blocks').setAttribute('aria-pressed', String(pdfView === 'blocks'));
  $('pdf-table').setAttribute('aria-pressed', String(pdfView === 'table'));
  if (!filtered.length) {
    if (pdfFiles.length) results.append(pdfNode('p', '검색 결과가 없습니다.', 'pdf-empty'));
    return;
  }

  const tableView = pdfView === 'table';
  const container = pdfNode(tableView ? 'table' : 'div', '', tableView ? 'pdf-table' : 'pdf-blocks');
  const rows = tableView ? container.createTBody() : container;
  if (tableView) {
    const heading = container.createTHead().insertRow();
    for (const label of ['PDF 제목', '간단 설명', '업로드일']) {
      const cell = pdfNode('th', label);
      cell.scope = 'col';
      heading.append(cell);
    }
  }
  for (const file of filtered) {
    const row = pdfNode(tableView ? 'tr' : 'article');
    const link = pdfNode('a', pdfFileTitle(file), 'pdf-file-link');
    link.href = 'https://drive.google.com/file/d/' + encodeURIComponent(file.id) + '/view';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    const description = pdfNode(tableView ? 'td' : 'p', file.description || '—', 'pdf-summary');
    const date = pdfNode(tableView ? 'td' : 'p', file.createdTime ? pdfDate.format(new Date(file.createdTime)) : '—', 'pdf-date');
    const title = pdfNode(tableView ? 'td' : 'h2');
    title.append(link);
    row.append(title, description, date);
    rows.append(row);
  }
  results.append(container);
}

async function loadPdfLibrary({ authorize = false } = {}) {
  if (pdfLoading || pdfUploading) return;
  const status = $('pdf-status');
  if (!currentDriveToken() && !authorize) {
    pdfFiles = [];
    renderPdfLibrary();
    status.textContent = '새로고침을 눌러 Google Drive에 연결하세요.';
    return;
  }
  pdfLoading = true;
  $('pdf-refresh').disabled = true;
  status.textContent = 'PDF 목록을 불러오는 중…';
  try {
    if (!currentDriveToken()) await requestDriveToken();
    const folderQuery = new URLSearchParams({
      supportsAllDrives: 'true',
      fields: 'id,mimeType,capabilities(canAddChildren,canListChildren)',
    });
    const folder = await (await driveFetch(PDF_API + '/' + PDF_FOLDER_ID + '?' + folderQuery)).json();
    if (folder.mimeType !== 'application/vnd.google-apps.folder' || folder.capabilities?.canListChildren === false) {
      throw new Error('이 Google 계정으로 폴더를 열 수 없습니다.');
    }
    $('pdf-add').disabled = folder.capabilities?.canAddChildren === false;
    const query = new URLSearchParams({
      q: "'" + PDF_FOLDER_ID + "' in parents and trashed = false and mimeType = 'application/pdf'",
      fields: 'nextPageToken,incompleteSearch,files(id,name,description,createdTime)',
      includeItemsFromAllDrives: 'true',
      supportsAllDrives: 'true',
      orderBy: 'createdTime desc',
      pageSize: '100',
    });
    const files = [];
    do {
      const page = await (await driveFetch(PDF_API + '?' + query)).json();
      if (page.incompleteSearch) throw new Error('Drive 검색 결과가 일부만 반환됐습니다. 새로고침해 주세요.');
      files.push(...(page.files || []));
      if (!page.nextPageToken) break;
      query.set('pageToken', page.nextPageToken);
    } while (true);
    pdfFiles = files;
    renderPdfLibrary();
    status.textContent = files.length ? files.length + '개' : '폴더에 등록된 PDF가 없습니다.';
    if ($('pdf-add').disabled) status.textContent += ' · 업로드하려면 폴더 편집 권한이 필요합니다.';
  } catch (error) {
    pdfFiles = [];
    renderPdfLibrary();
    status.textContent = /HTTP (403|404)/.test(error.message)
      ? '폴더를 열 수 없습니다. 연결한 Google 계정에 이 폴더의 보기 권한이 있는지 확인해 주세요.'
      : error.message;
  } finally {
    pdfLoading = false;
    $('pdf-refresh').disabled = false;
  }
}

async function submitPdfUpload(event) {
  event.preventDefault();
  if (pdfUploading) return;
  const file = $('pdf-file').files[0];
  const title = $('pdf-name').value.trim().replace(/\.pdf$/i, '');
  const status = $('pdf-upload-status');
  if (!file || !title || (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf')) {
    status.textContent = 'PDF 파일을 선택하고 제목을 입력해 주세요.';
    return;
  }
  pdfUploading = true;
  $('pdf-submit').disabled = true;
  $('pdf-cancel').disabled = true;
  status.textContent = 'Drive에 PDF를 올리는 중…';
  try {
    if (!currentDriveToken()) await requestDriveToken();
    if (!(await file.slice(0, 1024).text()).includes('%PDF-')) throw new Error('올바른 PDF 파일을 선택해 주세요.');
    const uploaded = await uploadBlobToDrive(file, title + '.pdf', 'application/pdf', PDF_FOLDER_ID, $('pdf-description').value.trim());
    const entry = {
      ...uploaded,
      name: uploaded.name || title + '.pdf',
      description: uploaded.description ?? $('pdf-description').value.trim(),
    };
    pdfFiles = [entry, ...pdfFiles.filter(file => file.id !== entry.id)];
    $('pdf-search').value = '';
    renderPdfLibrary();
    $('pdf-status').textContent = 'PDF를 Drive에 올렸습니다.';
    $('pdf-upload-dialog').close();
  } catch (error) {
    status.textContent = /HTTP (403|404)/.test(error.message)
      ? '업로드하려면 연결한 Google 계정에 이 폴더의 편집 권한이 필요합니다.'
      : error.message;
  } finally {
    pdfUploading = false;
    $('pdf-submit').disabled = false;
    $('pdf-cancel').disabled = false;
  }
}

$('pdf-search').oninput = renderPdfLibrary;
$('pdf-refresh').onclick = () => loadPdfLibrary({ authorize: true });
$('pdf-blocks').onclick = () => { pdfView = 'blocks'; renderPdfLibrary(); };
$('pdf-table').onclick = () => { pdfView = 'table'; renderPdfLibrary(); };
$('pdf-add').onclick = () => {
  if (pdfLoading) return;
  $('pdf-upload-form').reset();
  $('pdf-upload-status').textContent = '';
  $('pdf-upload-dialog').showModal();
};
$('pdf-file').onchange = () => {
  $('pdf-name').value = $('pdf-file').files[0]?.name.replace(/\.pdf$/i, '') || '';
};
$('pdf-cancel').onclick = () => $('pdf-upload-dialog').close();
$('pdf-upload-dialog').oncancel = event => { if (pdfUploading) event.preventDefault(); };
$('pdf-upload-form').onsubmit = submitPdfUpload;
