"""Extract the training plan from the '1 в день' sheet of cycle*.xlsm into plan.json.
Usage: python3 -I tools/extract.py path/to/cycle.xlsm > plan.json"""
import json, re, sys, zipfile, datetime

SHEET = '1 в день'
# Ukrainian labels for the app; anything not listed passes through unchanged.
UK = {
    'Присед': 'Присід', 'Присед на груди': 'Присід зі штангою на грудях',
    'Жим лежа': 'Жим лежачи', 'Жим лежа без моста': 'Жим лежачи без мосту',
    'Жим гантелей': 'Жим гантелей', 'Жим гантелей на наклонной': 'Жим гантелей на похилій',
    'Жим на наклонной': 'Жим на похилій лаві', 'Жим стоя': 'Жим стоячи',
    'Жим средним хватом': 'Жим середнім хватом', 'Французский жим': 'Французький жим',
    'Становая тяга': 'Станова тяга', 'Тяга на прямых ногах': 'Тяга на прямих ногах',
    'Наклоны': 'Нахили',
    'ЖМ': 'Жим', 'ЖИМ': 'Жим', 'ПР': 'Присід', 'ТГ': 'Тяга', 'ОФП': 'ЗФП',
    'Легкая': 'Легке', 'Средняя': 'Середнє', 'Тяжелая': 'Важке',
    'На заминку разгибания ног, кроссовер, сведения для груди, трицепс':
        'На заминку: розгинання ніг, кросовер, зведення на груди, трицепс',
    'На заминку сгибания ног, наклоны с палкой, гиперэк с весом, лодочка':
        'На заминку: згинання ніг, нахили з палицею, гіперекстензія з вагою, човник',
    'На заминку бицепс, трицепс, пресс, икры, хват':
        'На заминку: біцепс, трицепс, прес, литки, хват',
}
uk = lambda s: UK.get(s, s)

SET_COLS = [('G', 'H', 'I', 'J'), ('K', 'L', 'M', 'N'), ('O', 'P', 'Q', 'R'),
            ('S', 'T', 'U', 'V'), ('W', 'X', 'Y', 'Z'), ('AA', 'AB', 'AC', 'AD')]

z = zipfile.ZipFile(sys.argv[1])
ss = [''.join(re.findall(r'<t[^>]*>([^<]*)</t>', si))
      for si in re.findall(r'<si>(.*?)</si>', z.read('xl/sharedStrings.xml').decode(), re.S)]
wb = z.read('xl/workbook.xml').decode()
rels = z.read('xl/_rels/workbook.xml.rels').decode()
rid = re.search(r'<sheet [^>]*name="%s"[^>]*r:id="([^"]+)"' % SHEET, wb).group(1)
target = re.search(r'<Relationship [^>]*Id="%s"[^>]*Target="([^"]+)"' % rid, rels) or \
         re.search(r'Target="([^"]+)"[^>]*Id="%s"' % rid, rels)
xml = z.read('xl/' + target.group(1).replace('/xl/', '')).decode()

rows = {}
for rn, body in re.findall(r'<row [^>]*r="(\d+)"[^>]*>(.*?)</row>', xml, re.S):
    cells = {}
    for ref, attr, inner in re.findall(r'<c r="([A-Z]+)\d+"([^>]*?)(?:/>|>(.*?)</c>)', body, re.S):
        f = re.search(r'<f[^>]*>(.*?)</f>', inner or '')
        if ref == 'AH' and f:
            cells['AH_f'] = f.group(1)
        v = re.search(r'<v>(.*?)</v>', inner or '')
        if not v:
            continue
        val = v.group(1)
        if 't="s"' in attr:
            val = ss[int(val)]
        elif 't="str"' not in attr:
            try:
                val = float(val)
            except ValueError:
                pass
        if val != '':
            cells[ref] = val
    rows[int(rn)] = cells

def num(x):
    return x if isinstance(x, float) else None

def date(serial):
    return (datetime.date(1899, 12, 30) + datetime.timedelta(days=int(serial))).isoformat()

# Layout: microcycle blocks of 56 rows starting at row 2 (summary, headers,
# then 6 days x (8 exercise rows + 1 total row)).
plan = []
start = 2
while start in rows or start + 2 in rows:
    days = []
    for d in range(6):
        first = start + 2 + d * 9
        exs, day_date = [], None
        for r in range(first, first + 8):
            c = rows.get(r, {})
            if isinstance(c.get('A'), float):
                day_date = day_date or date(c['A'])
            name = c.get('D')
            if not isinstance(name, str) or not name.strip():
                continue
            sets = []
            for w, rp, s, p in SET_COLS:
                if num(c.get(rp)) and num(c.get(s)):
                    sets.append({'w': num(c.get(w)), 'r': int(c[rp]), 's': int(c[s]), 'p': num(c.get(p))})
            exs.append({'row': r, 'name': uk(name.strip()), 'grp': uk(c.get('C', '')), 'load': uk(c.get('B', '')),
                        'k': num(c.get('E')) or 1, 'm': num(c.get('F')) or 1,
                        'pm': num(c.get('AH')), 'sets': sets, 'note': uk(c.get('AL', ''))})
        if exs:
            days.append({'date': day_date, 'ex': exs})
    if not days:
        break
    plan.append({'days': days})
    start += 56

# 1RM model: in the first microcycle the main lifts have a typed-in 1RM and every other
# exercise's 1RM is a formula of one of them (=AH4*0.8); later microcycles scale it up.
# Store each exercise as base lift + ratio to that lift's first-microcycle 1RM, so the
# app can rebuild every 1RM and planned weight from three numbers.
first = [e for d in plan[0]['days'] for e in d['ex']]
by_row = {e['row']: e for e in first}
def base_of(e):
    ref = re.fullmatch(r'AH(\d+)(?:\*[\d.]+)?', rows[e['row']].get('AH_f', ''))
    return base_of(by_row[int(ref.group(1))]) if ref and int(ref.group(1)) in by_row else e
base_name = {e['name']: base_of(e)['name'] for e in first}
bases = {base_of(e)['name']: base_of(e)['pm'] for e in first if base_of(e)['pm']}
for mc in plan:
    for d in mc['days']:
        for e in d['ex']:
            e.pop('row')
            b = base_name.get(e['name'])
            if b in bases and e['pm']:
                e['base'], e['rel'] = b, round(e['pm'] / bases[b], 6)

json.dump({'bases': bases, 'cycles': plan}, sys.stdout, ensure_ascii=False, separators=(',', ':'))
