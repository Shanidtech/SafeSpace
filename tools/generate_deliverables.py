from pathlib import Path
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, Table, TableStyle, KeepTogether
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase import pdfmetrics
import re

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / 'docs'
OUT = ROOT / 'deliverables'
OUT.mkdir(exist_ok=True)

styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name='CoverTitle', parent=styles['Title'], fontName='Helvetica-Bold', fontSize=30, leading=35, textColor=colors.HexColor('#FFFFFF'), alignment=TA_CENTER, spaceAfter=12))
styles.add(ParagraphStyle(name='CoverSub', parent=styles['Normal'], fontName='Helvetica', fontSize=15, leading=20, textColor=colors.HexColor('#D9C6FF'), alignment=TA_CENTER))
styles.add(ParagraphStyle(name='H1x', parent=styles['Heading1'], fontName='Helvetica-Bold', fontSize=18, leading=22, textColor=colors.HexColor('#5424A8'), spaceBefore=12, spaceAfter=7))
styles.add(ParagraphStyle(name='H2x', parent=styles['Heading2'], fontName='Helvetica-Bold', fontSize=13, leading=16, textColor=colors.HexColor('#800E8B'), spaceBefore=9, spaceAfter=4))
styles.add(ParagraphStyle(name='Bodyx', parent=styles['BodyText'], fontName='Helvetica', fontSize=9.3, leading=13, spaceAfter=5, textColor=colors.HexColor('#20202A')))
styles.add(ParagraphStyle(name='Smallx', parent=styles['BodyText'], fontName='Helvetica', fontSize=7.8, leading=10, textColor=colors.HexColor('#555566')))
styles.add(ParagraphStyle(name='CodeX', parent=styles['Code'], fontName='Courier', fontSize=6.5, leading=8, textColor=colors.HexColor('#D9C6FF'), backColor=colors.HexColor('#12121A'), borderPadding=6))

def footer(canvas, doc):
    canvas.saveState(); canvas.setStrokeColor(colors.HexColor('#DDD8E8')); canvas.line(15*mm, 14*mm, 195*mm, 14*mm)
    canvas.setFont('Helvetica', 7); canvas.setFillColor(colors.HexColor('#777788')); canvas.drawString(15*mm, 9*mm, 'SafeSpace 2026 | Technical documentation')
    canvas.drawRightString(195*mm, 9*mm, f'Page {doc.page}'); canvas.restoreState()

def esc(s):
    return s.replace('&','&amp;').replace('<','&lt;').replace('>','&gt;')

def inline(s):
    s = esc(s)
    s = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', s)
    s = re.sub(r'`(.+?)`', r'<font name="Courier">\1</font>', s)
    return s

def parse_md(path):
    story=[]; lines=path.read_text(encoding='utf-8').splitlines(); i=0
    while i<len(lines):
        line=lines[i]
        if not line.strip(): i+=1; continue
        if line.startswith('```'):
            buf=[]; i+=1
            while i<len(lines) and not lines[i].startswith('```'):
                buf.append(lines[i]); i+=1
            i+=1; story.append(Paragraph(esc('\n'.join(buf)).replace('\n','<br/>'), styles['CodeX'])); story.append(Spacer(1,4)); continue
        if line.startswith('# '): story.append(Paragraph(inline(line[2:]), styles['H1x'])); i+=1; continue
        if line.startswith('## '): story.append(Paragraph(inline(line[3:]), styles['H1x'])); i+=1; continue
        if line.startswith('### '): story.append(Paragraph(inline(line[4:]), styles['H2x'])); i+=1; continue
        if line.startswith('|'):
            rows=[]
            while i<len(lines) and lines[i].startswith('|'):
                parts=[p.strip() for p in lines[i].strip('|').split('|')]
                if not all(set(p)<=set('-: ') for p in parts): rows.append([Paragraph(inline(p), styles['Smallx']) for p in parts])
                i+=1
            if rows:
                t=Table(rows, repeatRows=1, colWidths=[42*mm, 58*mm, 70*mm]); t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),colors.HexColor('#5424A8')),('TEXTCOLOR',(0,0),(-1,0),colors.white),('GRID',(0,0),(-1,-1),0.35,colors.HexColor('#D9D9E2')),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),5),('RIGHTPADDING',(0,0),(-1,-1),5),('TOPPADDING',(0,0),(-1,-1),4),('BOTTOMPADDING',(0,0),(-1,-1),4)])); story += [Spacer(1,3), t, Spacer(1,6)]
            continue
        if re.match(r'^\d+\. ', line) or line.startswith('- '):
            buf=[]
            while i<len(lines) and (re.match(r'^\d+\. ', lines[i]) or lines[i].startswith('- ')):
                txt=re.sub(r'^(?:\d+\. |-)\s*','',lines[i]); buf.append('• '+inline(txt)); i+=1
            story.append(Paragraph('<br/>'.join(buf), styles['Bodyx'])); continue
        buf=[line.strip()]; i+=1
        while i<len(lines) and lines[i].strip() and not lines[i].startswith(('#','```','|','- ')):
            buf.append(lines[i].strip()); i+=1
        story.append(Paragraph(inline(' '.join(buf)), styles['Bodyx']))
    return story

def make_blueprint():
    out=OUT/'SAFESPACE_MASTER_BLUEPRINT.pdf'
    doc=SimpleDocTemplate(str(out), pagesize=A4, rightMargin=17*mm,leftMargin=17*mm,topMargin=17*mm,bottomMargin=19*mm)
    story=[Table([[Paragraph('SAFESPACE 2026', styles['CoverTitle'])],[Paragraph('Master Blueprint', styles['CoverTitle'])],[Paragraph('Your Safety. Your Privacy. Your Freedom.', styles['CoverSub'])],[Spacer(1,28)],[Paragraph('Technical reference and hackathon source document', styles['CoverSub'])],[Paragraph('Version 1.0 | 23 November 2026', styles['CoverSub'])]], colWidths=[176*mm], rowHeights=[35,35,35,35,25,25], style=TableStyle([('BACKGROUND',(0,0),(-1,-1),colors.HexColor('#0A0A0F')),('VALIGN',(0,0),(-1,-1),'MIDDLE'),('ALIGN',(0,0),(-1,-1),'CENTER'),('BOX',(0,0),(-1,-1),0,colors.HexColor('#0A0A0F'))])), PageBreak(), Paragraph('Contents and evidence policy', styles['H1x']), Paragraph('This PDF is generated from the repository audit and the source-of-truth Markdown blueprint. Implementation status is conservative: source code outranks narrative notes, and browser, provider and deployment dependencies are not presented as verified without evidence.', styles['Bodyx']), Spacer(1,8)]
    story += parse_md(DOCS/'SAFESPACE_MASTER_BLUEPRINT.md')
    doc.build(story, onFirstPage=footer, onLaterPages=footer)
    return out

def make_notes():
    out=OUT/'SAFESPACE_PRESENTATION_SPEAKER_NOTES.pdf'; doc=SimpleDocTemplate(str(out), pagesize=A4, rightMargin=18*mm,leftMargin=18*mm,topMargin=18*mm,bottomMargin=19*mm)
    story=[Paragraph('SafeSpace 2026 Presentation Speaker Notes', styles['H1x']), Paragraph('Target duration: 8-12 minutes. Notes are derived from the master blueprint and keep current implementation boundaries visible.', styles['Bodyx'])]
    story += parse_md(DOCS/'SAFESPACE_PRESENTATION_SPEAKER_NOTES.md'); doc.build(story,onFirstPage=footer,onLaterPages=footer); return out

def make_summary():
    out=OUT/'SAFESPACE_PROJECT_SUMMARY.pdf'; doc=SimpleDocTemplate(str(out), pagesize=A4, rightMargin=20*mm,leftMargin=20*mm,topMargin=20*mm,bottomMargin=19*mm)
    story=[Paragraph('SafeSpace 2026 Project Summary', styles['H1x']), Paragraph('SafeSpace is a TypeScript full-stack safety platform with a Next.js user app, Next.js admin panel and Express/Prisma API. Verified source coverage includes authentication, Gemini chat/live paths, SOS, trusted contacts, incident evidence, notifications, Journey Guardian, admin monitoring and emergency clustering.', styles['Bodyx']), Paragraph('Current implementation status', styles['H2x'])]
    rows=[[Paragraph('<b>Implemented</b>',styles['Smallx']),Paragraph('Core auth, user/admin apps, SOS lifecycle, contacts, incident CRUD/evidence, notifications, Gemini routes, Journey Guardian persistence, admin analytics and 1 km clustering.',styles['Smallx'])],[Paragraph('<b>Partial or pending</b>',styles['Smallx']),Paragraph('Live device/provider testing, GPS background behavior, email/Telegram delivery, incident integrity hardening, Journey SMS.',styles['Smallx'])],[Paragraph('<b>Not verified complete</b>',styles['Smallx']),Paragraph('Nearby safe-place map, emergency camera/audio recording linkage, production deployment and measured impact.',styles['Smallx'])]]
    t=Table(rows,colWidths=[35*mm,130*mm]); t.setStyle(TableStyle([('GRID',(0,0),(-1,-1),.35,colors.HexColor('#D9D9E2')),('BACKGROUND',(0,0),(0,-1),colors.HexColor('#EEEAF7')),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),6),('RIGHTPADDING',(0,0),(-1,-1),6),('TOPPADDING',(0,0),(-1,-1),6),('BOTTOMPADDING',(0,0),(-1,-1),6)])); story += [t,Spacer(1,10),Paragraph('SafeSpace 2026 — Your Safety. Your Privacy. Your Freedom.', styles['H2x'])]; doc.build(story,onFirstPage=footer,onLaterPages=footer); return out

if __name__=='__main__':
    print(make_blueprint()); print(make_notes()); print(make_summary())
