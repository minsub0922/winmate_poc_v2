"""Validate furniture-bound occupants against their immutable people recipes."""
import math

SEATS = {'chair', 'taskchair', 'sofa', 'bench', 'stool'}
TABLES = {'desk', 'table', 'roundtable', 'coffeetable', 'conference', 'reception', 'counter', 'island'}
MEALS = {'meal', 'ricebowl', 'lunchtray', 'pasta', 'salad', 'breakfast'}


def finite(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def yaw(point, angle):
    x, y, z = point
    return [x*math.cos(angle)+z*math.sin(angle), y, -x*math.sin(angle)+z*math.cos(angle)]


def rotate(point, angles):
    x, y, z = point
    rx, ry, rz = angles
    x, y = x*math.cos(rz)-y*math.sin(rz), x*math.sin(rz)+y*math.cos(rz)
    x, z = x*math.cos(ry)+z*math.sin(ry), -x*math.sin(ry)+z*math.cos(ry)
    return [x, y*math.cos(rx)-z*math.sin(rx), y*math.sin(rx)+z*math.cos(rx)]


def cloud(parts):
    points = []
    for part in parts:
        w, h, d = part['size']
        shape = part['shape']
        low = [-w, -h, -d] if shape == 'sphere' else [-w, -h/2, -d] if shape == 'cylinder' else [-w, -h, -d*.2] if shape == 'torus' else [-w/2, -h/2, -d/2]
        high = [-v for v in low]
        if shape == 'lathe':
            radius = max(p[0] for p in part['profile'])
            low = [-radius*w, min(p[1] for p in part['profile'])*h, -radius*d]
            high = [radius*w, max(p[1] for p in part['profile'])*h, radius*d]
        for x in (low[0], high[0]):
            for y in (low[1], high[1]):
                for z in (low[2], high[2]):
                    points.append([a+b for a, b in zip(rotate([x,y,z], part.get('rotate', [0,0,0])), part['position'])])
    return points


def bounds(points):
    return ([min(p[i] for p in points) for i in range(3)], [max(p[i] for p in points) for i in range(3)])


def world(points, owner):
    return [[a+b for a,b in zip(yaw(p,-math.radians(owner['rotation'])), [owner['x'],owner['elevation'],owner['z']])] for p in points]


def furniture_bounds(obj, asset):
    w,h,d = asset['size']
    t = math.radians(obj['rotation'])
    ew,ed = abs(w*math.cos(t))+abs(d*math.sin(t)), abs(d*math.cos(t))+abs(w*math.sin(t))
    return ([obj['x']-ew/2,obj['elevation'],obj['z']-ed/2], [obj['x']+ew/2,obj['elevation']+h,obj['z']+ed/2])


def overlap(a,b,pad=.025):
    return all(a[0][i] < b[1][i]+(-.012 if i == 1 else pad) and a[1][i] > b[0][i]-(-.012 if i == 1 else pad) for i in range(3))


MODES = {'seat': 'sit', 'stand': 'stand', 'bed': 'lie', 'ride': 'ride', 'floor': 'floor'}
BEDS = {'bed', 'hospitalbed', 'sofa'}
RIDES = {'treadmill', 'fitness-equipment', 'bench'}


def union(boxes):
    return ([min(b[0][i] for b in boxes) for i in range(3)], [max(b[1][i] for b in boxes) for i in range(3)])


def band(parts, low, high):
    """다른 물건의 높이에 걸치는 부분만 모은 몸의 범위 (people-placement-geometry.js bodyBands)."""
    hit = [b for b in parts if b[1][1] > low+.012 and b[0][1] < high-.012]
    return union(hit) if hit else None


def staged_error(owner, person, host, actor, byid):
    """버전 2 — 자세 · 사용 제품으로 적은 사람. 규칙은 people-placement-geometry.js 와 같다."""
    mode, offset, scale = person.get('mode'), person.get('offset'), person.get('scale')
    if not isinstance(offset, list) or len(offset) != 3 or not all(finite(n) and abs(n) <= 4 for n in offset) or not finite(scale) or not .6 <= scale <= 1.12 or not finite(person.get('rotation')):
        return '사람 연출 참조·위치가 올바르지 않습니다.'
    if mode not in MODES or actor['pose'] != MODES[mode]:
        return '사람 연출의 자세가 올바르지 않습니다.'
    if mode == 'seat' and host['kind'] not in SEATS and host['kind'] != 'bed':
        return '착석 연출에는 알맞은 의자가 필요합니다.'
    if mode == 'bed' and host['kind'] not in BEDS:
        return '누운 연출에는 침대가 필요합니다.'
    if mode == 'ride' and host['kind'] not in RIDES:
        return '운동 연출에는 운동 기구가 필요합니다.'
    uses = person.get('uses', [])
    if not isinstance(uses, list) or len(uses) > 8 or not all(isinstance(i, str) for i in uses):
        return '사람 연출의 사용 제품 참조가 올바르지 않습니다.'
    wanted = [*uses, *([person['targetId']] if person.get('targetId') else [])]
    if any(i not in byid or byid[i]['roomId'] != owner['roomId'] for i in wanted):
        return '사람 연출의 작업 대상을 찾지 못했습니다.'
    return None


def relation(owner, person, other, byid):
    if other['id'] == owner['id'] or other.get('mount') == 'held' or other.get('supportId') == owner['id']:
        return 'own'
    if person.get('targetId') and other.get('supportId') == person['targetId']:
        return 'own'
    uses = person.get('uses', [])
    if other['id'] in uses or owner.get('supportId') == other['id'] or any(byid.get(i, {}).get('supportId') == other['id'] for i in uses):
        return 'use'
    if person.get('zone') and person['zone'] == other.get('zone'):
        return 'use'
    return None


def validate_people(scene, assets):
    objects = scene['objects']
    byid = {o['id']:o for o in objects}
    rooms = {r['id']:r for r in scene['rooms']}
    groups, actors, foods, staged = [], {}, {}, {}

    def inside(b, r):
        if b[0][0]<r['x']+.0599 or b[1][0]>r['x']+r['width']-.0599 or b[0][2]<r['z']+.0599 or b[1][2]>r['z']+r['depth']-.0599 or b[0][1]<-.0051 or b[1][1]>r['height']-.0399:
            raise ValueError('사람 연출이 공간 경계를 벗어납니다.')
        if b[1][2]>r['z']+r['depth']-1.15 and b[0][0]<r['x']+r['width']/2+.66 and b[1][0]>r['x']+r['width']/2-.66:
            raise ValueError('사람 연출이 출입 동선을 막습니다.')

    for owner in objects:
        people = owner.get('people', [])
        limit = 6 if isinstance(people,list) and any(isinstance(p,dict) and p.get('version')==2 for p in people) else 4
        if not isinstance(people,list) or len(people)>limit:
            raise ValueError(f'가구별 사람 연출은 최대 {limit}명입니다.')
        host = assets[owner['assetId']]
        for index, person in enumerate(people):
            if not isinstance(person,dict):raise ValueError('사람 연출 참조가 올바르지 않습니다.')
            source = assets.get(person.get('sourceAssetId'), {})
            actor = next((a for a in source.get('actors',[]) if a['id']==person.get('actorId')), None)
            offset, scale = person.get('offset'), person.get('scale')
            if person.get('version')==2:
                if source.get('assetGroup')!='people' or not actor:raise ValueError('사람 연출 참조·위치가 올바르지 않습니다.')
                error = staged_error(owner,person,host,actor,byid)
                if error:raise ValueError(error)
                key = (source['id'],actor['id'])
                if key not in staged:
                    parts = [p for p in source['parts'] if p.get('actorId')==actor['id']]
                    staged[key] = [(p.get('limb')=='arm',[[v/actor['scale'] for v in yaw([q[i]-actor['anchor'][i] for i in range(3)], -actor['rotation'])] for q in cloud([p])]) for p in parts]
                turn = -math.radians(person['rotation'])
                placed = [(arm,bounds(world([[v+offset[i] for i,v in enumerate(yaw([n*scale for n in q], turn))] for q in points],owner))) for arm,points in staged[key]]
                every = [b for _,b in placed]
                core = [b for arm,b in placed if not arm] or every
                b = union(every)
                inside(b,rooms[owner['roomId']])
                groups.append(dict(owner=owner,person=person,index=index,bounds=b,food=None,all=every,core=core,body=union(core)))
                continue
            if source.get('assetGroup')!='people' or not actor or person.get('version')!=1 or person.get('mode') not in ('seat','stand','bed') or not isinstance(offset,list) or len(offset)!=3 or not all(finite(n) and abs(n)<=4 for n in offset) or not finite(scale) or not .7<=scale<=1.12 or not finite(person.get('rotation')):
                raise ValueError('사람 연출 참조·위치가 올바르지 않습니다.')
            if person['mode']=='seat' and (host['kind'] not in SEATS or actor['pose']!='sit'):
                raise ValueError('착석 연출에는 알맞은 의자가 필요합니다.')
            if person['mode']=='seat' and (abs(offset[0])>host['size'][0]/2-.12 or abs(offset[2])>host['size'][2]/2-.1):
                raise ValueError('사람을 의자 좌판 안에 배치해 주세요.')
            if person['mode']=='stand' and actor['pose']!='stand':
                raise ValueError('서 있는 연출의 자세가 올바르지 않습니다.')
            if person['mode']=='bed' and (host['kind']!='hospitalbed' or source['id']!='people:doctor-bed-round' or actor['roleId']!='patient'):
                raise ValueError('침상 연출에는 의료 침상이 필요합니다.')
            target = byid.get(person.get('targetId'))
            if person.get('targetId') and (not target or target['roomId']!=owner['roomId']):
                raise ValueError('사람 연출의 작업 대상을 찾지 못했습니다.')
            key = (source['id'],actor['id'])
            if key not in actors:
                original = cloud([p for p in source['parts'] if p.get('actorId')==actor['id']])
                actors[key] = [[v/actor['scale'] for v in yaw([p[i]-actor['anchor'][i] for i in range(3)], -actor['rotation'])] for p in original]
            local = [[v+offset[i] for i,v in enumerate(yaw([n*scale for n in p], -math.radians(person['rotation'])))] for p in actors[key]]
            b = bounds(world(local,owner))
            inside(b,rooms[owner['roomId']])
            food_bounds = None
            if person.get('meal') is not None:
                meal = person['meal']
                if not isinstance(meal,dict):raise ValueError('식사 연출의 식기 참조가 올바르지 않습니다.')
                food = assets.get(meal.get('sourceAssetId'),{})
                mo, ms = meal.get('offset'),meal.get('scale')
                if not target or not isinstance(mo,list) or len(mo)!=3 or not all(finite(n) for n in mo) or not finite(ms) or not .6<=ms<=1:
                    raise ValueError('식사 연출의 식기 참조가 올바르지 않습니다.')
                if food.get('id') not in foods:
                    points = cloud([p for p in food.get('parts',[]) if p.get('component')=='tool' and p.get('objectType') in MEALS])
                    if not points:raise ValueError('식사 연출의 식기 참조가 올바르지 않습니다.')
                    lo,hi = bounds(points)
                    center = [(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2]
                    foods[food['id']] = [[p[i]-center[i] for i in range(3)] for p in points]
                fp = foods[food['id']]
                lo,hi = bounds(fp)
                ta = assets[target['assetId']]
                if any(abs(mo[i])+(hi[i]-lo[i])*ms/2>ta['size'][i]/2-.0249 for i in (0,2)) or abs(mo[1]-ta.get('supportSurfaceHeight',ta['size'][1]))>.0251:
                    raise ValueError('식기가 테이블 상판을 벗어납니다.')
                food_bounds = bounds(world([[p[i]*ms+mo[i] for i in range(3)] for p in fp],target))
            groups.append(dict(owner=owner,person=person,index=index,bounds=b,food=food_bounds))
    for group in groups:
        owner, person, b = group['owner'],group['person'],group['bounds']
        if person['version']==2:
            check_staged(group,groups,objects,byid,assets)
            continue
        for other in objects:
            if other['id']==owner['id'] or other['roomId']!=owner['roomId'] or assets[other['assetId']]['kind']=='rug':continue
            intentional = person['mode']=='seat' and person.get('targetId')==other['id'] and owner.get('facing',{}).get('targetId')==other['id'] and assets[other['assetId']]['kind'] in TABLES
            if not intentional and overlap(b,furniture_bounds(other,assets[other['assetId']])):
                raise ValueError('사람 연출이 가구·제품과 겹칩니다.')
            if group['food'] and other['id']!=person.get('targetId') and overlap(group['food'],furniture_bounds(other,assets[other['assetId']]),.01):
                raise ValueError('식기가 다른 오브젝트와 겹칩니다.')
        for other in groups:
            if other is group or other['owner']['roomId']!=owner['roomId']:continue
            if overlap(b,other['bounds'],.04):raise ValueError('사람 연출끼리 겹칩니다.')


def check_staged(group, groups, objects, byid, assets):
    owner, person = group['owner'], group['person']
    related = {}
    for other in objects:
        if other['roomId'] != owner['roomId'] or assets[other['assetId']]['kind'] == 'rug':
            continue
        link = relation(owner, person, other, byid)
        related[other['id']] = link
        box = furniture_bounds(other, assets[other['assetId']])
        if other['id'] == owner['id']:
            part = band(group['core'], box[0][1], box[1][1]) if person['mode'] == 'stand' else None
            if part and overlap(part, box, -.0201):
                raise ValueError('사람 연출이 제품과 겹칩니다.')
            continue
        if link == 'own':
            continue
        target = person['mode'] == 'seat' and person.get('targetId') == other['id'] and owner.get('facing', {}).get('targetId') == other['id'] and assets[other['assetId']]['kind'] in TABLES
        part = None if target else band(group['core'] if link == 'use' else group['all'], box[0][1], box[1][1])
        if part and overlap(part, box, -.0201 if link == 'use' else .0249):
            raise ValueError('사람 연출이 가구·제품과 겹칩니다.')
    for other in groups:
        if other is group or other['owner']['roomId'] != owner['roomId']:
            continue
        same_owner = other['owner']['id'] == owner['id']
        if not same_owner and related.get(other['owner']['id'], 'own') == 'own':
            continue
        near = same_owner or person.get('zone') and person['zone'] == other['person'].get('zone')
        body = other.get('body', other['bounds'])
        if overlap(group['body'], body, .0099) if near else overlap(group['bounds'], other['bounds'], .0199):
            raise ValueError('사람 연출끼리 겹칩니다.')
