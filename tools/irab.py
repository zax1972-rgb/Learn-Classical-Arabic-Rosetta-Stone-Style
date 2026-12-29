"""Gives the English of an i'rab phrase: what the word is, its case, and its sign."""
import re
R=[ # first match wins; the first few cover two joined words at once
(r'^اللام (الفارقة|فارقة)، و\S+ خبر','the distinguishing lām and the predicate'),(r'^اللام المزحلقة[^،]*، و\S+ خبر','the lām of emphasis and the predicate'),(r'^اللام المزحلقة، و\S+ فعل','the lām of emphasis and a present verb'),(r'^اللام واقعة[^،]*، و\S+ (فعل|وفاعل)','the lām of the reply and its verb'),
(r'^(الواو|الفاء)? ?حرف عطف[^،]*، و\S+ معطوف','joining particle and the joined noun'),(r'^لن حرف نصب، و\S+ فعل','lan and its verb'),(r'^أنْ حرف مصدري ونصب، و\S+ فعل','maṣdar particle and its verb'),(r'^الهمزة للاستفهام، ولم','question particle and lam'),(r'^الأولى حرف تفصيل','particle of detail'),
(r'^فعل ماضٍ والفاعل مستتر','past verb'),(r'^فعل ماضٍ وفاعل مرفوع','verb and its doer'),
(r'^(.* )?نائب فاعل','proxy-subject (of a passive verb)'),(r'^فعل وفاعل ومفعول','verb, doer and object'),(r'^فعل وفاعل','verb and its doer'),(r'^(مبتدأ وخبر|مبتدأ مرفوع وخبر)','subject and predicate'),
(r'^فعل الشرط','verb of the condition'),(r'^(جواب الشرط|فعل جواب)','verb of the reply'),(r'^جملة جواب القسم','reply to the oath'),
(r'^اسم فعل','verbal noun (acts as a verb)'),(r'^اسم صوت','sound noun'),(r'^فعل ماضٍ من أفعال القلوب','verb of the heart, with its doer attached'),(r'^فعل ماضٍ (ناقص )?من أفعال المقاربة','verb of nearness or hope'),(r'^فعل ماضٍ ناقص','defective past verb (sister of kāna)'),(r'^فعل ماضٍ (جامد|لإنشاء)','fixed verb of praise or blame'),(r'^فعل ماضٍ (للتعجب|جاء)','verb of surprise'),
(r'^فعل ماضٍ مبني للمجهول','passive past verb'),(r'^فعل ماضٍ (وفاعل|والفاعل)|^فعل ماضٍ.*(والتاء (ضمير متصل )?فاعل|والتاء فاعل)|^فعل ماضٍ.*ونا فاعل|^فعل ماضٍ، والواو','past verb with its doer attached'),(r'^\S+ فعل ماضٍ|^فعل ماضٍ','past verb'),
(r'^فعل مضارع ناقص','defective present verb'),(r'^فعل مضارع مبني للمجهول','passive present verb'),(r'^فعل مضارع','present verb'),(r'^فعل أمر','command verb'),
(r'^جار ومجرور|^الباء حرف جر،|^حرف جر، و','genitive particle and its noun'),(r'^لفظ الجلالة','the name of Allah'),(r'^فاعل|^(أبو|وجهُ) فاعل','doer (subject of the verb)'),
(r'^(المخصوص|مخصوص)','the one praised or blamed'),(r'^مبتدأ مؤخر','subject, placed after its predicate'),(r'^مبتدأ','subject (starts the sentence)'),(r'^خبر مقدم','predicate, placed first'),
(r'^خبر (كان|أصبح|ليس|صار|أمسى|ظل|زال|دام|يكن)','predicate of a sister of kāna'),(r'^خبر (إن|أن|لعل|ليت|كأن|لكن)','predicate of a sister of inna'),(r'^خبر ما','predicate of mā'),(r'^خبر','predicate'),
(r'^اسم (كان|أصبح|ليس|صار|أمسى|ظل|زال|يكن)','noun of a sister of kāna'),(r'^اسم (كاد|عسى)','noun of kāda or ʿasā'),(r'^اسم (إن|لعل|ليت|كأن|لكن)','noun of a sister of inna'),(r'^اسم ما','noun of mā'),(r'^اسم لا','noun of the lā of total negation'),
(r'^مفعول به أول','first object'),(r'^مفعول به ثانٍ','second object'),(r'^مفعول به','object'),(r'^مفعول مطلق','absolute object (from the same root)'),(r'^مفعول لأجله','object of purpose'),(r'^مفعول معه','object of accompaniment'),
(r'^مضاف إليه','second term of an iḍāfah'),(r'^اسم مجرور','noun after a genitive particle'),(r'^نعت','adjective'),(r'^بدل','substitute'),(r'^عطف بيان','explaining noun'),(r'^توكيد لفظي','emphasis by repeating'),(r'^توكيد','emphasis'),(r'^معطوف','joined noun'),
(r'^حال','ḥāl (state)'),(r'^تمييز','specification (tamyīz)'),(r'^مستثنى','the one excepted'),(r'^منادى','the one called'),
(r'ضمير فصل','separating pronoun'),(r'^ضمير متصل|^النون للوقاية','attached pronoun'),(r'^ضمير منفصل','detached pronoun'),(r'^حرف خطاب','letter of address'),
(r'^اسم إشارة','demonstrative noun'),(r'^اسم موصول','relative noun'),(r'^(\S+ )?اسم شرط','conditional noun'),(r'^(اسم استفهام|كم الاستفهامية)','question noun'),(r'^(اسم خبري|كم الخبرية)','kam of abundance'),(r'^(اسم تعجب|ما التعجبية)','the mā of surprise'),
(r'^ظرف زمان|^ظرف لما|^ظرف للزمان|^حينَ ظرف','adverb of time'),(r'^ظرف','adverb of place'),(r'^اسم مبني','indeclinable noun'),
(r'^لا الناهية|^حرف نهي','the lā of prohibition'),(r'^لام الأمر','the lām of command'),(r'^واو المعية','the waw that means "with"'),
(r'^حرف قسم','particle of oath'),(r'^حرف جر زائد|^حرف زائد','extra particle'),(r'^حرف جر','genitive particle'),(r'^(إنْ المخففة|أنْ المخففة|مخففة|حرف توكيد مخفف|حرف تشبيه مخفف|حرف ابتداء مخفف|حرف عطف مخفف)','lightened particle'),(r'^حرف توكيد','particle of emphasis (inna)'),
(r'^حرف (ترجٍّ|تمنٍّ|تشبيه|استدراك)','sister of inna'),(r'^(حرف استقبال)','particle of the future'),(r'^حرف (تحقيق|تقليل)','the particle qad'),(r'^(حرف استفهام|همزة استفهام|الهمزة للاستفهام)','question particle'),
(r'^حرف نداء','calling particle'),(r'^(حرف نفي وجزم)','lam: negates and makes jussive'),(r'^(حرف نفي ونصب|لن حرف)','lan: negates the future'),(r'^ما حرف نفي،','mā (not) and its verb'),(r'^(حرف نفي)','particle of negation'),
(r'^(حرف مصدري|\S+ حرف مصدري)','maṣdar particle'),(r'^حرف جواب','particle of reply'),(r'^(الواو حرف عطف|الفاء حرف عطف|حرف عطف|الأولى حرف تفصيل)','joining particle'),(r'^حرف (شرط|امتناع)','conditional particle'),
(r'^حرف (تحضيض|توبيخ|عرض)','particle of urging'),(r'^حرف ردع','particle of rebuke'),(r'^حرف تفسير','particle of explanation'),(r'^حرف تنبيه','particle of notice'),
(r'^أداة استثناء','particle of exception'),(r'^أداة حصر','particle of restriction (only)'),(r'^(رابطة|الفاء رابطة)','the fa of the reply'),(r'^(اللام واقعة)','the lām of the reply'),(r'^(اللام الفارقة|اللام فارقة)','the distinguishing lām'),(r'^اللام المزحلقة','the lām of emphasis'),
]
def role(a):
    a=re.sub('إنَّ','إن',a);a=re.sub('([\u064b-\u0650\u0652])(\u0651)',r'\2\1',a)
    for p,e in R:
        p=re.sub('([\u064b-\u0650\u0652])(\u0651)',r'\2\1',p)
        if re.search(p,a): return e
def english(a):
    r=role(a);o=[r or ''];parts=re.split('، (?!ممنوع)',a);first=parts[1] if re.search(' and (the|its|a) (?!noun|doer|object)',r or '') and len(parts)>1 else parts[0];verb='فعل مضارع' in first or 'الشرط' in first
    if 'لفظًا' in a: o.append('genitive in form only')
    elif re.search(r'\bمرفوع',first): o.append('raised' if verb else 'nominative')
    elif 'منصوب' in first: o.append('subjunctive' if verb else 'accusative')
    elif 'مجرور' in first and 'جار ومجرور' not in first and r and 'particle and' not in r: o.append('genitive')
    elif 'مجزوم' in first: o.append('jussive')
    SG='(الضمة|الفتحة|الكسرة|السكون|الألف|الواو|الياء|حذف النون|ثبوت النون|حذف حرف العلة)'
    m=re.search('وعلامة (?:رفعه|نصبه|جره|جزمه) '+SG,a) or re.search('مرفوع ب(الضمة|الواو|الألف)|منصوب ب(الفتحة|الكسرة|الياء)|مجرور ب(الكسرة|الفتحة|الياء)|مجزوم ب(السكون|حذف النون)',a)
    if m: o.append('sign: '+{'الضمة':'ḍammah','الفتحة':'fatḥah','الكسرة':'kasrah','السكون':'sukūn','الألف':'alif','الواو':'wāw','الياء':'yāʾ','حذف النون':'the nūn is dropped','ثبوت النون':'the nūn stays','حذف حرف العلة':'the weak letter is dropped'}[next(x for x in m.groups() if x)]+(' (estimated)' if 'المقدر' in a else ''))
    m=re.search(r'مبني(?:ة)? على (الفتح|السكون|الضم|الكسر|الألف|الواو|حذف النون|حذف حرف العلة|فتح الجزأين)',a)
    if m and not re.search('مرفوع|منصوب|مجرور|مجزوم',first): o.append('fixed on '+{'الفتح':'fatḥah','السكون':'sukūn','الضم':'ḍammah','الكسر':'kasrah','الألف':'alif','الواو':'wāw','حذف النون':'dropping the nūn','حذف حرف العلة':'dropping the weak letter','فتح الجزأين':'fatḥah in both parts'}[m[1]])
    m=re.search(r'في محل (رفع|نصب|جر|جزم)',first)
    if m: o.append('in the place of '+{'رفع':'nominative','نصب':'accusative','جر':'genitive','جزم':'jussive'}[m[1]])
    if 'ممنوع من الصرف' in a: o.append('diptote')
    return r,', '.join(o)
def kind(a): # verb, particle or noun; where two words are joined, the second one counts
    m=re.match(r'^(الواو|الفاء|اللام|الباء|لن|أنْ|حرف)( [^،]*)?، و\S+ (اسم|معطوف|خبر|فعل|وفاعل)',a)
    if m: return 'v' if m[3] in('فعل','وفاعل') else 'n'
    if a.startswith('اسم '): return 'n'
    if re.search(r'^(\S+ )?(فعل (ماضٍ|مضارع|أمر|الشرط|وفاعل)|جواب الشرط|ما حرف نفي،)',a): return 'v'
    if re.search(r'^(حرف|أداة|رابطة|همزة|مخففة|لا الناهية|لام الأمر|واو المعية|الفاء|الواو|اللام|الهمزة|الأولى|(إنْ|أنْ) المخففة)',a): return 'p'
    return 'n'
if __name__=='__main__':
    import parse
    S={}
    for u in parse.units:
        for s in u['s']:
            for w,a in s['i']: S[a]=english(a)
    print({k:sum(kind(a)==k for a in S) for k in 'vpn'});print(len(S),'NO ROLE',[a for a,(r,_) in S.items() if not r])
    import random;random.seed(3)
    for a in random.sample(list(S),45): print(a,'=>',S[a][1])
