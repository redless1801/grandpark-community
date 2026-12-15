'use strict';

const quoteFormats = {
  pdf: { label: 'PDF', library: '/vendor/jspdf.umd.min.js' },
  xlsx: { label: '엑셀', library: '/vendor/exceljs.min.js' },
  png: { label: '이미지' },
  html: { label: 'HTML' },
};
const quoteFontUrl = '/vendor/NanumGothic-Regular.ttf';
const quoteFontName = 'QuoteNanum';
const quoteLibraries = new Map();
let quoteFontLoad;

function quoteExportReport() {
  const scope = byId('quote-export-scope').value;
  const site = byId('quote-export-site').value || 'all';
  const scopes = scope === 'both' ? ['library', 'study'] : [scope];
  const lines = scopes.flatMap((room) => quoteCategories(room).flatMap((category) =>
    quoteGroup(category).filter((line) => line.count > 0).map((line) => {
      const extraCosts = lineExtraCosts(line);
      return { ...line, room: views[room], category: categories[category].label,
        extraCosts, extraTotal: sumExtraCosts(extraCosts), subtotal: linePrice(line), missing: quotePriceMissing(line) };
    })));
  const sites = quoteSiteGroups(lines);
  const groups = site === 'all' ? sites : sites.filter((group) => group.key === site);
  return {
    scope: scope === 'both' ? '작은도서관·스터디룸' : views[scope],
    scopes,
    mode: scopes.includes('study') ? studyModes[state.studyMode].label : '',
    site: site !== 'all' && groups.length ? groups[0].label : '',
    details: byId('quote-export-details').checked,
    date: today(), sites, groups,
    total: groups.reduce((value, group) => value + group.subtotal, 0),
    extraTotal: groups.reduce((value, group) => value + group.items.reduce((sum, line) => sum + line.extraTotal, 0), 0),
    missing: groups.reduce((value, group) => value + group.missing, 0),
    count: groups.reduce((value, group) => value + group.items.length, 0),
  };
}

function updateQuoteExport(refreshSites = false) {
  if (refreshSites) {
    const select = byId('quote-export-site');
    const selected = select.value;
    const { sites } = quoteExportReport();
    select.replaceChildren(new Option('전체 사이트', 'all'), ...sites.map(({ key, label }) => new Option(label, key)));
    if (sites.some(({ key }) => selected === key)) select.value = selected;
  }
  const { count, total, missing, extraTotal } = quoteExportReport();
  byId('quote-export-summary').textContent = count
    ? `${count}개 품목 · 합계 ${money(total)}${extraTotal ? ` · 기타 비용 ${money(extraTotal)} 포함` : ''}${missing ? ` · 단가 미확인 ${missing}건 제외` : ''}`
    : '내보낼 견적이 없습니다. 구매 견적에서 상품과 수량을 선택하세요.';
  byId('quote-export-download').disabled = !count;
  byId('quote-export-error').hidden = true;
}

function openQuoteExport() {
  const dialog = byId('quote-export-dialog');
  if (byId('quote-export-form').getAttribute('aria-busy') === 'true') {
    dialog.showModal();
    return;
  }
  const scope = scopeForQuote();
  byId('quote-export-scope').value = scope;
  byId('quote-export-site').value = 'all';
  updateQuoteExport(true);
  dialog.showModal();
}

async function captureQuoteLayouts(scopes, includePlan, includeScene, layouts) {
  if (!includePlan && !includeScene) return;
  const { products, quoteLines, studyMode, planner: { mat, rooms } } = state;
  const data = structuredClone({ products, quoteLines, studyMode, planner: { mat, rooms } });
  for (const room of scopes) {
    const items = roomLayoutItems(room, data);
    if (includePlan) {
      const template = document.createElement('template');
      template.innerHTML = floorSvg(room, { data, items, includeEditor: false });
      const canvas = await floorCaptureCanvas(template.content.firstElementChild);
      layouts.push({ title: `${views[room]} 평면도`, canvas, extension: 'png' });
    }
    if (includeScene) {
      try {
        const canvas = await roomSceneCapture(room, data, items);
        layouts.push({ title: `${views[room]} 3D 배치`, canvas, extension: 'jpeg' });
      } catch {
        throw new Error('3D 배치 이미지를 만들지 못했습니다. WebGL을 지원하는 브라우저에서 다시 시도하거나 3D 배치 포함을 해제해 주세요.');
      }
    }
  }
}

function quoteLayoutImage({ canvas, extension }) {
  return canvas.toDataURL(`image/${extension}`, .92);
}

function loadQuoteLibrary(path) {
  if (!quoteLibraries.has(path)) {
    quoteLibraries.set(path, new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = path;
      script.onload = resolve;
      script.onerror = () => {
        quoteLibraries.delete(path);
        script.remove();
        reject(new Error('파일 생성 기능을 불러오지 못했습니다. 다시 시도해 주세요.'));
      };
      document.head.append(script);
    }));
  }
  return quoteLibraries.get(path);
}

function loadQuoteFont() {
  quoteFontLoad ??= (async () => {
    const response = await fetch(quoteFontUrl);
    if (!response.ok) throw new Error('견적서 한글 글꼴을 불러오지 못했습니다.');
    const bytes = await response.arrayBuffer();
    const face = new FontFace(quoteFontName, bytes);
    document.fonts.add(await face.load());
    return bytes;
  })().catch((error) => {
    quoteFontLoad = null;
    throw error;
  });
  return quoteFontLoad;
}

function quoteSpecifications(product) {
  const verified = catalogueSpecLabel(product);
  if (verified) return [product.seats ? `${product.seats}인용` : '', verified].filter(Boolean).join(' · ');
  const model = product.model || {};
  const dimensions = [['가로', model.width], ['세로', model.depth], ['높이', model.height]]
    .filter(([, value]) => value).map(([label, value]) => `${label} ${value}cm`);
  return [product.seats ? `${product.seats}인용` : '', ...dimensions].filter(Boolean).join(' · ');
}

function quoteHtmlDetails(product) {
  const url = webUrl(product.url);
  const fields = [
    ['판매처', product.store], ['사양', quoteSpecifications(product)],
    ['옵션·배송 메모', product.note], ['가격 확인일', product.date],
  ].filter(([, value]) => value).map(([label, value]) =>
    `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`);
  if (url) fields.push(`<div><dt>구매 링크</dt><dd><a href="${esc(url)}" rel="noreferrer">상품 페이지 열기</a></dd></div>`);
  return fields.length ? `<dl>${fields.join('')}</dl>` : '';
}

function quoteHtml(report) {
  const summary = [report.scope, report.mode, report.site].filter(Boolean).join(' · ');
  const groups = report.groups.map((group, index) => `
    <section aria-labelledby="site-${index}">
      <h2 id="site-${index}"><span>${esc(group.label)}</span> <small>${quoteSiteSubtotal(group)}</small></h2>
      <div class="table-scroll" role="region" aria-labelledby="site-${index}" tabindex="0">
        <table aria-labelledby="site-${index}">
          <thead><tr><th scope="col">품목 및 상품명</th><th scope="col">수량</th>
            <th scope="col">단가</th><th scope="col">기타 비용</th><th scope="col">소계</th></tr></thead>
          ${group.items.map((line) => {
            const { product, room, category, count, extraCosts } = line;
            const details = report.details ? quoteHtmlDetails(product) : '';
            return `<tbody><tr class="item">
              <th scope="row"><small>${esc(room)} · ${esc(category)}</small>${esc(product.name)}</th>
              <td><span class="mobile-label" aria-hidden="true">수량</span>${koreanNumber.format(count)}</td>
              <td><span class="mobile-label" aria-hidden="true">단가</span>${product.price == null ? '미확인' : money(product.price)}</td>
              <td class="item-extras"><span class="mobile-label" aria-hidden="true">기타 비용</span>
                <div>${extraCosts.length ? extraCosts.map(({ name, amount }) =>
                  `<span>${esc(name)} ${money(amount)}</span>`).join('') : '—'}</div></td>
              <td><span class="mobile-label" aria-hidden="true">소계</span>${quoteLinePrice(line)}</td>
            </tr>${details ? `<tr><td colspan="5">${details}</td></tr>` : ''}</tbody>`;
          }).join('')}
        </table>
      </div>
    </section>`).join('');
  const layouts = report.layouts?.length ? `<section aria-labelledby="layouts-title" class="quote-layouts">
    <h2 id="layouts-title">공간 배치</h2>
    ${report.layouts.map((layout) => `<figure>
      <figcaption>${esc(layout.title)}</figcaption>
      <img src="${quoteLayoutImage(layout)}" alt="${esc(layout.title)} 이미지" width="${layout.canvas.width}" height="${layout.canvas.height}">
    </figure>`).join('')}
  </section>` : '';
  const documentText = `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>롯데캐슬그랑파르크 공간 구성 견적</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; color: #26352c; background: #f4f6f2; font: 15px/1.5 system-ui, sans-serif; }
    main { max-width: 920px; margin: auto; padding: clamp(16px, 5vw, 48px); }
    h1 { margin: 5px 0 10px; font-size: clamp(24px, 5vw, 38px); }
    p { margin: 5px 0; }
    small { color: #536559; font-size: .88em; font-weight: 500; }
    .total { margin: 22px 0; padding: 16px; border: 1px solid #d8e5d9; border-radius: 12px; background: #e8f0e7; }
    .total strong { display: inline-block; margin-inline: 8px; font-size: 1.45em; }
    section { margin: 18px 0; background: white; border: 1px solid #d8e5d9; border-radius: 12px; }
    h2 { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 6px 14px;
      margin: 0; padding: 12px 14px; color: #315643; font-size: 18px; overflow-wrap: anywhere; }
    .table-scroll { overflow: auto; border-radius: 0 0 12px 12px; }
    table { border-collapse: collapse; width: 100%; }
    th, td { padding: 8px clamp(4px, 1.4vw, 14px); text-align: right; font-variant-numeric: tabular-nums; }
    th:first-child, td[colspan] { text-align: left; }
    thead { color: #315643; background: #edf3ec; }
    tbody { border-top: 1px solid #e1e8e1; }
    tbody th { font-weight: 650; overflow-wrap: anywhere; }
    tbody th small { display: block; }
    tbody td:not([colspan]) { white-space: nowrap; }
    tbody td.item-extras { white-space: normal; overflow-wrap: anywhere; }
    .item-extras span:not(.mobile-label) { display: block; }
    dl { margin: 0 0 5px; padding: 9px 12px; background: #f4f6f2; }
    dl div + div { margin-top: 4px; }
    dl div { display: grid; grid-template-columns: minmax(68px, max-content) minmax(0, 1fr); gap: 8px; }
    dt { color: #536559; }
    dd { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
    a { color: #245c83; }
    .quote-layouts figure { margin: 0 14px 16px; break-inside: avoid; }
    .quote-layouts figcaption { margin: 0 0 6px; font-weight: 650; }
    .quote-layouts img { display: block; width: 100%; height: auto; border: 1px solid #d8e5d9; border-radius: 8px; }
    footer { margin-top: 24px; color: #536559; font-size: 13px; }
    .mobile-label { display: none; }
    @media screen and (max-width: 520px) {
      thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
      table, tbody, tr, td[colspan] { display: block; }
      .item { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); padding: 8px 12px; gap: 3px 10px; }
      .item th { grid-column: 1 / -1; padding: 0 0 4px; }
      .item td { display: flex; justify-content: space-between; gap: 3px; padding: 1px 0; font-size: 13px; }
      .mobile-label { display: inline; color: #536559; }
      td[colspan] { padding: 0 12px 8px; }
      dl { font-size: 13px; }
    }
    @media print {
      body { background: white; }
      main { padding: 0; }
      .table-scroll { overflow: visible; }
      h2 { break-after: avoid; }
      tbody { break-inside: avoid; }
      a::after { content: " (" attr(href) ")"; overflow-wrap: anywhere; }
    }
  </style>
</head>
<body>
  <main>
    <header>
      <p>롯데캐슬그랑파르크</p>
      <h1>공간 구성 견적</h1>
      <p>${esc(summary)} · <time datetime="${esc(report.date)}">${esc(report.date)}</time></p>
    </header>
    <div class="total">
      <span>예상 합계</span><strong>${money(report.total)}</strong><small>${report.count}개 품목</small>
      ${report.extraTotal ? `<p>기타 비용 ${money(report.extraTotal)} 포함</p>` : ''}
      ${report.missing ? `<p>단가 미확인 ${report.missing}건의 자재비는 합계에서 제외됩니다.</p>` : ''}
    </div>
    ${groups}
    ${layouts}
    <footer>입력한 기타 비용을 포함했습니다. 별도 옵션은 판매처 조건을 확인하세요.</footer>
  </main>
</body>
</html>`;
  return new Blob([documentText], { type: 'text/html;charset=utf-8' });
}

const reportWidth = 800;
const reportHeight = 1131;
const reportMargin = 42;
const reportInk = '#26352c';
const reportGreen = '#315643';
const reportMuted = '#536559';
const reportRule = '#e1e8e1';
const reportColumnEnds = [444, 548, 647, 747];
const reportColumnTitles = ['수량', '단가 (원)', '기타 비용 (원)', '소계 (원)'];

function wrapReportText(context, value, width) {
  return String(value).split('\n').flatMap((paragraph) => {
    const lines = [];
    let line = '';
    for (const word of paragraph.trim().split(/\s+/)) {
      const candidate = line ? line + ' ' + word : word;
      if (context.measureText(candidate).width <= width) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      for (const character of word) {
        if (line && context.measureText(line + character).width > width) {
          lines.push(line);
          line = '';
        }
        line += character;
      }
    }
    if (line || !lines.length) lines.push(line);
    return lines;
  });
}

function quoteReportPages(report) {
  const context = document.createElement('canvas').getContext('2d');
  const pages = [];
  let page;
  let y;
  const setFont = (size) => { context.font = `${size}px "${quoteFontName}"`; };
  const wrapped = (value, width, size) => {
    setFont(size);
    return wrapReportText(context, value, width);
  };
  const rectangle = (x, top, width, height, color) => page.push({ shape: 'rectangle', x, y: top, width, height, color });
  const text = (value, x, baseline, size, color = reportInk, options = {}) => {
    value = String(value);
    setFont(size);
    const measured = context.measureText(value).width;
    const fitted = Math.max(8, Math.min(size, size * (options.width || measured || 1) / (measured || 1)));
    page.push({ shape: 'text', value, x, y: baseline, size: fitted, color,
      align: options.align || 'left', link: options.link, width: measured * fitted / size });
  };
  const columns = (values, baseline, size, color) => values.forEach((value, index) =>
    text(value, reportColumnEnds[index], baseline, size, color, { align: 'right', width: 93 }));
  const newPage = (layout) => {
    page = [];
    pages.push(page);
    rectangle(0, 0, reportWidth, reportHeight, '#ffffff');
    rectangle(0, 0, reportWidth, 10, reportGreen);
    text('롯데캐슬그랑파르크', reportMargin, 54, 17, reportGreen);
    text('공간 구성 견적', reportMargin, 96, 35);
    text(report.date, reportWidth - reportMargin, 57, 15, reportMuted, { align: 'right' });
    text([report.scope, report.mode, report.site].filter(Boolean).join(' · '), reportMargin, 126, 15, reportMuted);
    if (layout) {
      text(layout.title, reportMargin, 168, 23, reportGreen);
      const { canvas } = layout;
      const scale = Math.min((reportWidth - reportMargin * 2) / canvas.width, 846 / canvas.height);
      const width = canvas.width * scale;
      const height = canvas.height * scale;
      page.push({ shape: 'image', layout, x: (reportWidth - width) / 2, y: 193, width, height });
      return;
    }
    rectangle(reportMargin, 146, reportWidth - reportMargin * 2, 64, '#ebf2ec');
    text(`예상 합계  ·  ${report.count}개 품목`, reportMargin + 15, 176, 15, reportGreen);
    text(money(report.total), reportWidth - reportMargin - 15, 183, 27, reportGreen, { align: 'right' });
    const notes = [report.extraTotal ? `기타 비용 ${money(report.extraTotal)} 포함` : '',
      report.missing ? `단가 미확인 ${report.missing}건의 자재비 제외` : ''].filter(Boolean).join(' · ');
    if (notes) text(notes, reportMargin + 15, 196, 12, reportMuted);
    rectangle(reportMargin, 223, reportWidth - reportMargin * 2, 33, '#f3f6f3');
    text('공간 · 품목 및 상품명', reportMargin + 10, 245, 14, reportGreen);
    columns(reportColumnTitles, 245, 13, reportGreen);
    y = 267;
  };
  const siteHeading = (group, continued) => {
    rectangle(reportMargin, y, reportWidth - reportMargin * 2, 28, '#e7efe8');
    text(group.label + (continued ? ' · 계속' : ''), reportMargin + 10, y + 19, 15, reportGreen, { width: 444 });
    text(`사이트 소계 ${money(group.subtotal)}`, reportColumnEnds.at(-1), y + 19, 14, reportGreen, { align: 'right', width: 250 });
    y += 35;
  };

  newPage();
  for (const group of report.groups) {
    let continued = false;
    for (const line of group.items) {
      const { product } = line;
      const title = wrapped(product.name, 335, 16);
      const descriptions = [
        ...line.extraCosts.map(({ name, amount }) => [`${name}  ${money(amount)}`, '']),
        ...(report.details ? [
          [product.store && product.store !== group.label ? `판매처  ${product.store}` : '', ''],
          [quoteSpecifications(product), ''],
          [product.note ? `옵션·배송 메모  ${product.note}` : '', ''],
          [product.date ? `가격 확인일  ${product.date}` : '', ''],
          [webUrl(product.url), webUrl(product.url)],
        ] : []),
      ].flatMap(([value, link]) => value ? wrapped(value, 685, 13).map((part) => ({ part, link })) : []);
      const rowHeight = Math.max(55, 35 + title.length * 19);
      if (y + rowHeight + (descriptions.length ? 18 : 0) + (continued ? 0 : 35) > 1050) {
        newPage();
        siteHeading(group, continued);
      } else if (!continued) {
        siteHeading(group, false);
      }
      text(`${line.room} · ${line.category}`, reportMargin + 10, y + 17, 12, reportMuted);
      title.forEach((part, index) => text(part, reportMargin + 10, y + 39 + index * 19, 16));
      const number = (value) => koreanNumber.format(value);
      columns([number(line.count), product.price == null ? '미확인' : number(product.price),
        line.extraCosts.length ? number(line.extraTotal) : '–',
        line.missing ? line.subtotal ? `${number(line.subtotal)}+` : '미산정' : number(line.subtotal)], y + 36, 15, reportInk);
      y += rowHeight;
      for (const { part, link } of descriptions) {
        if (y + 18 > 1050) {
          newPage();
          siteHeading(group, true);
          text(`${product.name} · 계속`, reportMargin + 10, y + 17, 15, reportGreen, { width: 685 });
          y += 37;
        }
        text(part, reportMargin + 10, y, 13, link ? '#245c83' : reportMuted, { link });
        y += 18;
      }
      if (descriptions.length) y += 6;
      rectangle(reportMargin, y - 2, reportWidth - reportMargin * 2, 1, reportRule);
      continued = true;
    }
    y += 8;
  }

  report.layouts?.forEach(newPage);

  pages.forEach((commands, index) => {
    page = commands;
    rectangle(reportMargin, 1071, reportWidth - reportMargin * 2, 1, reportRule);
    text('금액은 원화 기준이며 입력한 기타 비용을 포함합니다. 별도 옵션은 판매처에 확인하세요.', reportMargin, 1094, 12, reportMuted);
    text(`${index + 1} / ${pages.length}`, reportWidth - reportMargin, 1094, 12, reportMuted, { align: 'right' });
  });
  return pages;
}

function quotePdf(pages, fontBytes) {
  const { jsPDF } = window.jspdf;
  const document = new jsPDF({ unit: 'pt', format: 'a4', putOnlyUsedFonts: true, compress: true });
  const bytes = new Uint8Array(fontBytes);
  let raw = '';
  for (let offset = 0; offset < bytes.length; offset += 8192) raw += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  document.addFileToVFS('QuoteNanum.ttf', btoa(raw));
  document.addFont('QuoteNanum.ttf', quoteFontName, 'normal');
  document.setFont(quoteFontName);
  document.setProperties({ title: '롯데캐슬그랑파르크 공간 구성 견적' });
  const scale = document.internal.pageSize.getWidth() / reportWidth;
  pages.forEach((page, index) => {
    if (index) document.addPage();
    for (const command of page) {
      const { x, y, width, height, size, align, value, color, link } = command;
      if (command.shape === 'rectangle') {
        document.setFillColor(color);
        document.rect(x * scale, y * scale, width * scale, height * scale, 'F');
      } else if (command.shape === 'image') {
        document.addImage(quoteLayoutImage(command.layout), command.layout.extension.toUpperCase(),
          x * scale, y * scale, width * scale, height * scale, undefined, 'FAST');
      } else {
        document.setFontSize(size * scale);
        document.setTextColor(color);
        document.text(value, x * scale, y * scale, { align });
        if (link) document.link(x * scale, (y - size) * scale, width * scale, (size + 3) * scale, { url: link });
      }
    }
  });
  return document.output('blob');
}

function quotePng(page) {
  const canvas = document.createElement('canvas');
  canvas.width = reportWidth * 2;
  canvas.height = reportHeight * 2;
  const context = canvas.getContext('2d');
  context.scale(2, 2);
  for (const command of page) {
    const { x, y, width, height, size, align, value, color } = command;
    context.fillStyle = color;
    if (command.shape === 'rectangle') {
      context.fillRect(x, y, width, height);
    } else if (command.shape === 'image') {
      context.drawImage(command.layout.canvas, x, y, width, height);
    } else {
      context.font = `${size}px "${quoteFontName}"`;
      context.textAlign = align;
      context.fillText(value, x, y);
    }
  }
  return new Promise((resolve, reject) => canvas.toBlob((blob) => {
    canvas.width = canvas.height = 1;
    if (blob) resolve(blob);
    else reject(new Error('견적 이미지를 생성할 수 없습니다.'));
  }, 'image/png'));
}

async function quoteWorkbook(report) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('품목별 견적', { views: [{ state: 'frozen', ySplit: 1 }] });
  const columns = [
    ['구매 사이트', 18], ['공간', 16], ['품목', 19], ['상품명', 48], ['수량', 9],
    ['단가 (원)', 15], ['기타 비용 (원)', 15], ['소계 (원)', 16], ['가격 상태', 18], ['기타 비용 내역', 35],
  ];
  if (report.details) columns.push(['판매처', 20], ['사양', 32], ['옵션·배송 메모', 53], ['가격 확인일', 15], ['구매 링크', 51]);
  sheet.columns = columns.map(([header, width]) => ({ header, width }));
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: report.count + 1, column: columns.length } };
  for (const group of report.groups) for (const { product, room, category, count, extraCosts, extraTotal, subtotal, missing } of group.items) {
    const data = [group.label, room, category, product.name, count, product.price ?? null, extraTotal, subtotal,
      missing ? '단가 미확인' : '확인', extraCosts.map(({ name, amount }) => `${name} ${money(amount)}`).join('\n')];
    if (report.details) {
      const url = webUrl(product.url);
      data.push(product.store || '', quoteSpecifications(product), product.note || '', product.date || '',
        url ? { text: url, hyperlink: url } : '');
    }
    const row = sheet.addRow(data);
    if (report.details && webUrl(product.url)) row.getCell(columns.length).font = { color: { argb: 'FF245C83' }, underline: true };
    const estimatedLines = Math.max(product.name.length / 25, extraCosts.length, report.details ? (product.note || '').length / 26 : 0);
    row.height = Math.max(27, Math.min(180, Math.ceil(estimatedLines) * 15 + 8));
  }
  [6, 7, 8].forEach((index) => { sheet.getColumn(index).numFmt = '#,##0"원"'; });

  const summary = workbook.addWorksheet('사이트별 합계');
  summary.columns = [{ width: 26 }, { width: 16 }, { width: 24 }, { width: 22 }];
  summary.addRow(['롯데캐슬그랑파르크 공간 구성 견적']);
  summary.mergeCells('A1:D1');
  summary.addRow(['작성일', report.date]);
  summary.addRow(['공간', [report.scope, report.mode].filter(Boolean).join(' · ')]);
  summary.addRow(['구매 사이트', '품목 수', '단가 미확인', '소계 (원)']);
  report.groups.forEach(({ label, items, missing, subtotal }) => summary.addRow([label, items.length, missing, subtotal]));
  const total = summary.addRow(['예상 합계', report.count, report.missing, report.total]);
  if (report.extraTotal) summary.addRow(['합계에 포함된 기타 비용', '', '', report.extraTotal]);
  summary.getColumn(4).numFmt = '#,##0"원"';
  summary.addRow(['단가 미확인 품목의 자재비는 합계에서 제외됩니다.']);
  summary.mergeCells(`A${summary.rowCount}:D${summary.rowCount}`);
  for (const grid of [sheet, summary]) grid.eachRow((row) => {
    row.alignment = { vertical: 'middle', wrapText: true };
    if (!row.height) row.height = 22;
  });
  for (const row of [sheet.getRow(1), summary.getRow(1), summary.getRow(4), total]) {
    row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF315643' } };
    row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    row.height = 26;
  }
  for (const layout of report.layouts ?? []) {
    const { title, canvas, extension } = layout;
    const layoutSheet = workbook.addWorksheet(title, {
      properties: { defaultColWidth: 8.43, defaultRowHeight: 15 },
      views: [{ showGridLines: false }],
    });
    layoutSheet.mergeCells('A1:O1');
    layoutSheet.getCell('A1').value = title;
    layoutSheet.getCell('A1').font = { bold: true, size: 15, color: { argb: 'FF315643' } };
    layoutSheet.getRow(1).height = 26;
    const image = workbook.addImage({ base64: quoteLayoutImage(layout), extension });
    const height = Math.round(960 * canvas.height / canvas.width);
    layoutSheet.addImage(image, {
      tl: { col: 0, row: 2 },
      br: { nativeCol: 15, nativeColOff: 0, nativeRow: 2 + Math.floor(height / 20), nativeRowOff: (height % 20) * 9525 },
      editAs: 'oneCell',
    });
  }
  return new Blob([await workbook.xlsx.writeBuffer()],
    { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

async function saveQuoteExport(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (form.getAttribute('aria-busy') === 'true') return;
  const report = quoteExportReport();
  if (!report.count) return;
  const format = new FormData(form).get('quote-format');
  const includePlan = byId('quote-export-plan').checked;
  const includeScene = byId('quote-export-scene').checked;
  report.layouts = [];
  const button = byId('quote-export-download');
  const summary = byId('quote-export-summary');
  const error = byId('quote-export-error');
  const basename = [`롯데캐슬그랑파르크-견적`, report.scope, report.site, report.details ? '상세' : '기본', report.date]
    .filter(Boolean).join('-').replace(/[\\/:*?"<>|]/g, '-');
  const controls = form.querySelectorAll('input, select, button');
  controls.forEach((control) => { control.disabled = true; });
  error.hidden = true;
  form.setAttribute('aria-busy', 'true');
  summary.textContent = `${quoteFormats[format].label} 파일을 만드는 중입니다…`;
  try {
    await captureQuoteLayouts(report.scopes, includePlan, includeScene, report.layouts);
    const library = quoteFormats[format].library;
    if (format === 'html') {
      downloadFile(quoteHtml(report), basename + '.html');
    } else if (format === 'xlsx') {
      await loadQuoteLibrary(library);
      downloadFile(await quoteWorkbook(report), basename + '.xlsx');
    } else {
      const [fontBytes] = await Promise.all([loadQuoteFont(), library ? loadQuoteLibrary(library) : null]);
      const pages = quoteReportPages(report);
      if (format === 'pdf') {
        downloadFile(quotePdf(pages, fontBytes), basename + '.pdf');
      } else if (pages.length === 1) {
        downloadFile(await quotePng(pages[0]), basename + '.png');
      } else {
        await loadQuoteLibrary('/vendor/fflate.min.js');
        const images = {};
        for (const [index, page] of pages.entries()) {
          const image = await quotePng(page);
          images[`견적-${String(index + 1).padStart(3, '0')}.png`] = new Uint8Array(await image.arrayBuffer());
        }
        downloadFile(new Blob([fflate.zipSync(images, { level: 0 })], { type: 'application/zip' }), basename + '-PNG.zip');
      }
    }
    summary.textContent = `${quoteFormats[format].label} 내려받기를 시작했습니다.`;
  } catch (failure) {
    updateQuoteExport();
    error.textContent = failure.message || '견적 파일을 만들지 못했습니다. 다시 시도해 주세요.';
    error.hidden = false;
  } finally {
    report.layouts.forEach(({ canvas }) => { canvas.width = canvas.height = 1; });
    controls.forEach((control) => { control.disabled = false; });
    form.removeAttribute('aria-busy');
    button.disabled = !quoteExportReport().count;
  }
}

function bindQuoteExport() {
  const form = byId('quote-export-form');
  form.addEventListener('change', (event) => updateQuoteExport(event.target.id === 'quote-export-scope'));
  form.addEventListener('submit', saveQuoteExport);
}
