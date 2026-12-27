"""Actual PNG silhouettes, at the approved shot cameras; requires Pillow.
The empty background isolates shape measurement, not scene contrast/occlusion.
Review the actual contextual movie frames as a separate visual check.
"""
from pathlib import Path
from PIL import Image, ImageDraw
import json, sys

root = Path(sys.argv[1])
def bounds(image):
    data = image.convert('RGB').tobytes()
    mask = Image.frombytes('L', image.size, bytes(255 if r > 150 and b > 150 and g < 70 else 0 for r,g,b in zip(data[::3],data[1::3],data[2::3])))
    box = mask.getbbox()
    assert box, 'No rendered Clawd silhouette'
    return {'box': list(box), 'width': box[2]-box[0], 'height': box[3]-box[1], 'pixels': sum(mask.histogram()[1:])}

rows=[]
clearance=json.loads((root/'clearance.json').read_text())
for scene in ['ClawdGymMobile','ClawdDrumMobile']:
    contact = Image.new('RGB',(10*180,350),'#171717');draw=ImageDraw.Draw(contact)
    for column,frame in enumerate([7,15,17,27,28]):
        images={}
        for mode in ['control','elastic']:
            path = next(p for p in (root/scene/mode).glob('*.png') if int(p.stem.split('-')[-1])==frame)
            images[mode]=Image.open(path).convert('RGB')
        measurements=[]
        for width in [360,180]:
            a,b=(im.resize((width,width*16//9),Image.Resampling.LANCZOS) for im in images.values())
            control,elastic=bounds(a),bounds(b)
            dw,dh=elastic['width']-control['width'],elastic['height']-control['height']
            wide=frame not in [15,17]
            width_min,height_min=(3,5) if width==360 else (1,2)
            aspect_change=(elastic['height']/elastic['width'])/(control['height']/control['width'])
            # Width alone is inappropriate at an edge-on yaw. Height and aspect
            # ratio still have to change substantially, and another airborne
            # view must independently prove the horizontal narrowing below.
            passed=(dw>=width_min and dh<=-height_min) if wide else (dw<=0 and dh>=height_min and aspect_change>=1.20)
            assert max(control['width'], control['height'])>= (30 if width==360 else 15) and min(control['width'], control['height'])>= (8 if width==360 else 4), f'{scene}: character too tiny to establish a readable control'
            measurements.append({'displayWidth':width,'control':control,'elastic':elastic,'widthChange':dw,'heightChange':dh,'aspectRatioChange':aspect_change,'passed':passed})
        rows.append({'scene':scene,'frame':frame,'phase':'airborne' if not wide else 'shared ground compression','measurements':measurements})
        for j,(mode,im) in enumerate(images.items()):
            im=im.resize((180,320),Image.Resampling.LANCZOS); contact.paste(im,((column*2+j)*180,25));draw.text(((column*2+j)*180+3,4),f'{frame} {mode}',fill='white')
    contact.save(root/f'{scene}-contact.png')
passed=all(m['passed'] for r in rows for m in r['measurements'])
airborne=[]
for scene in ['ClawdGymMobile','ClawdDrumMobile']:
    for frame in [15,17]:
        r=next(r for r in clearance if r['id']==scene and r['frame']==frame)
        assert r['soles']>0 and r['minimumMetres']>=0
        passed=passed and r['minimumPixels']>=6
        airborne.append(r)
for scene in ['ClawdGymMobile','ClawdDrumMobile']:
    for width in [360,180]:
        visible_narrowing=any(m['widthChange']<=(-3 if width==360 else -1) for r in rows if r['scene']==scene and r['phase']=='airborne' for m in r['measurements']if m['displayWidth']==width)
        passed=passed and visible_narrowing
report={'passed':passed,'airborneClearance':airborne,'frames':rows,'method':'Actual 360x640 antialiased shared-model silhouettes at the original gym/drum cameras and poses, compared with same-frame undeformed controls; repeated after Lanczos reduction to 180x320. This verifies screen-pixel shape change, not surrounding-scene contrast. Grounded and airborne changes must both clear fixed pixel thresholds.'}
(root/'proof.json').write_text(json.dumps(report,indent=2))
for r in rows: print(r['scene'],r['frame'],[(m['displayWidth'],m['widthChange'],m['heightChange'],m['passed'])for m in r['measurements']])
assert passed,'Squash/stretch failed the fixed mobile silhouette thresholds; inspect contact sheets'
