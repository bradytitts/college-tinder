import React, { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { GENDERS, Gender, HousingType, RoomWith } from '../data/demoProfiles';
import { Answers, QUIZ } from '../data/quiz';
import {
  AREAS,
  BUDGETS,
  CLASS_YEARS,
  COLLEGE_AREA,
  HIGH_SCHOOLS,
  HighSchool,
  OTHER_SCHOOLS,
  PATHS,
  Path,
  getCollege,
} from '../data/schools';
import { DirSchool, placeOf } from '../lib/collegeSearch';
import { initialInviteCode } from '../lib/invite';
import { monthLabel, monthOptions } from '../lib/pool';
import { Term, termLabel, termOptions } from '../lib/season';
import { MyProfile, useStore } from '../lib/store';
import { Button, C, Chip, Field, T } from '../ui';
import SchoolSearch from './SchoolSearch';

const STEPS = ['About you', 'After graduation', 'Housing', 'Lifestyle', 'Contact'];

export default function Onboarding() {
  const { saveProfile } = useStore();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<Gender | null>(null);
  const [roomWith, setRoomWith] = useState<RoomWith>('same');
  const [highSchool, setHighSchool] = useState<HighSchool | null>(null);
  const [classYear, setClassYear] = useState<number | null>(null);
  const [path, setPath] = useState<Path | null>(null);
  const [picked, setPicked] = useState<DirSchool | null>(null);
  const schoolId = picked?.id ?? null;
  const [decided, setDecided] = useState(true);
  const [focus, setFocus] = useState('');
  const [housing, setHousing] = useState<HousingType | null>(null);
  const [term, setTerm] = useState<Term | null>(null);
  const [dorms, setDorms] = useState<string[]>([]);
  const [area, setArea] = useState<string | null>(null);
  const [budget, setBudget] = useState<number | null>(null);
  const [moveIn, setMoveIn] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [phone, setPhone] = useState('');
  const [instagram, setInstagram] = useState('');
  const [bio, setBio] = useState('');
  const [referral, setReferral] = useState('');
  const [fromLink, setFromLink] = useState(false);

  // Opened from a friend's story link? Fill in their code automatically.
  useEffect(() => {
    initialInviteCode().then((c) => {
      if (c) {
        setReferral(c);
        setFromLink(true);
      }
    });
  }, []);

  const ageNum = parseInt(age, 10);
  const college = path === 'college' && schoolId ? getCollege(schoolId) : undefined;
  // Schools picked from the nationwide list (not one of the detailed local ones).
  const fromDirectory = !!picked && !getCollege(picked.id) && !OTHER_SCHOOLS.some((o) => o.id === picked.id);
  const schoolChosen = path === 'working' || !!picked;
  const schoolArea = picked ? COLLEGE_AREA[picked.id] ?? OTHER_SCHOOLS.find((o) => o.id === picked.id)?.area ?? (placeOf(picked) || undefined) : undefined;
  const areaChoices: readonly string[] = schoolArea && !(AREAS as readonly string[]).includes(schoolArea) ? [schoolArea, ...AREAS] : AREAS;
  const effectiveHousing: HousingType | null = path === 'college' ? housing : 'apartment';

  const pickPath = (p: Path) => {
    setPath(p);
    setPicked(null);
    setHousing(p === 'college' ? null : 'apartment');
    setDorms([]);
  };

  const pickSchool = (s: DirSchool | null) => {
    setPicked(s);
    setDorms([]);
    if (!s) return;
    const auto = COLLEGE_AREA[s.id] ?? OTHER_SCHOOLS.find((o) => o.id === s.id)?.area ?? (placeOf(s) || undefined);
    if (auto) setArea(auto);
  };

  const focusLabel = path === 'college' ? 'Major (or Undecided)' : path === 'working' ? 'What will you be doing?' : 'Program';
  const focusHint = path === 'college' ? 'e.g. Nursing' : path === 'working' ? 'e.g. Working at a restaurant' : 'e.g. Welding';

  const canNext = [
    name.trim().length > 0 && ageNum >= 17 && ageNum < 100 && !!gender && !!highSchool && !!classYear,
    !!path && schoolChosen && focus.trim().length > 0 && !!effectiveHousing,
    effectiveHousing === 'dorm'
      ? !!term && (!college || dorms.length > 0)
      : !!area && !!budget && !!moveIn,
    QUIZ.every((q) => answers[q.id] !== undefined),
    phone.replace(/\D/g, '').length >= 10 && bio.trim().length > 0,
  ][step];

  const toggleDorm = (d: string) =>
    setDorms((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : cur.length >= 5 ? cur : [...cur, d]));

  const finish = () => {
    const dorm = effectiveHousing === 'dorm';
    const p: MyProfile = {
      name: name.trim(),
      age: ageNum,
      gender: gender!,
      roomWith,
      highSchool: highSchool!,
      classYear: classYear!,
      path: path!,
      schoolId: path === 'working' ? undefined : schoolId!,
      schoolName: fromDirectory ? picked!.name : undefined,
      schoolPlace: fromDirectory ? placeOf(picked!) || undefined : undefined,
      schoolWeb: fromDirectory ? picked!.web || undefined : undefined,
      decided: path === 'working' ? undefined : decided,
      focus: focus.trim(),
      housing: effectiveHousing!,
      term: dorm ? term! : undefined,
      dorms: dorm ? dorms : [],
      area: dorm ? undefined : area!,
      budget: dorm ? undefined : budget!,
      moveIn: dorm ? undefined : moveIn!,
      bio: bio.trim(),
      answers,
      phone: phone.trim(),
      instagram: instagram.trim().replace(/^@/, ''),
      referredBy: referral.trim().toUpperCase() || undefined,
    };
    saveProfile(p);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 20, paddingTop: 56, paddingBottom: 40 }}>
      <Text style={{ color: C.gold, fontSize: 30, fontWeight: '900', letterSpacing: 3, marginBottom: 14 }}>ROOMIE</Text>
      <Text style={[T.sub, { marginBottom: 4 }]}>
        Step {step + 1} of {STEPS.length} · {STEPS[step]}
      </Text>
      <View style={{ height: 6, backgroundColor: C.line, borderRadius: 3, marginBottom: 24 }}>
        <View style={{ height: 6, width: `${((step + 1) / STEPS.length) * 100}%`, backgroundColor: C.brand, borderRadius: 3 }} />
      </View>

      {step === 0 && (
        <>
          {fromLink && (
            <View style={{ backgroundColor: C.raised, borderColor: C.gold, borderWidth: 1, borderRadius: 14, padding: 12, marginBottom: 14 }}>
              <Text style={[T.body, { color: C.gold, fontWeight: '700' }]}>🎉 A friend invited you (code {referral})</Text>
            </View>
          )}
          <Text style={[T.h1, { marginBottom: 6 }]}>Find your roommate 🏠</Text>
          <Text style={[T.sub, { marginBottom: 20 }]}>For dorms, shared apartments, college, trade school or work.</Text>
          <Field label="First name" value={name} onChangeText={setName} placeholder="Your first name" />
          <Field label="Age" value={age} onChangeText={setAge} keyboardType="number-pad" placeholder="17+" maxLength={2} />
          {age !== '' && ageNum < 17 && <Text style={{ color: C.bad, marginBottom: 10 }}>You must be 17 or older to join.</Text>}
          <Text style={[T.h3, { marginBottom: 8 }]}>I’m a</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 }}>
            {GENDERS.map((g) => (
              <Chip
                key={g.id}
                label={g.label}
                on={gender === g.id}
                onPress={() => {
                  setGender(g.id);
                  setRoomWith(g.id === 'nb' ? 'any' : 'same');
                }}
              />
            ))}
          </View>
          <Text style={[T.h3, { marginBottom: 8 }]}>High school</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 }}>
            {HIGH_SCHOOLS.map((h) => (
              <Chip key={h} label={h} on={highSchool === h} onPress={() => setHighSchool(h)} />
            ))}
          </View>
          <Text style={[T.h3, { marginBottom: 8 }]}>Class of</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 }}>
            {CLASS_YEARS.map((y) => (
              <Chip key={y} label={`${y}${y === 2027 ? ' (seniors)' : ''}`} on={classYear === y} onPress={() => setClassYear(y)} />
            ))}
          </View>
          <Field label="Friend’s invite code (optional)" value={referral} onChangeText={setReferral} autoCapitalize="characters" placeholder="e.g. AVERY27" />
        </>
      )}

      {step === 1 && (
        <>
          <Text style={[T.h2, { marginBottom: 12 }]}>What’s your plan after high school?</Text>
          {PATHS.map((p) => (
            <Chip key={p.id} label={`${p.emoji}  ${p.label}  ·  ${p.hint}`} on={path === p.id} onPress={() => pickPath(p.id)} />
          ))}

          {path && path !== 'working' && (
            <>
              <Text style={[T.h3, { marginTop: 14, marginBottom: 8 }]}>Which school?</Text>
              <SchoolSearch path={path} picked={picked} onPick={pickSchool} />
              {schoolId && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
                  <Chip label="✅ Committed" on={decided} onPress={() => setDecided(true)} />
                  <Chip label="🤔 Still deciding (my top pick)" on={!decided} onPress={() => setDecided(false)} />
                </View>
              )}
            </>
          )}

          {path && <Field label={focusLabel} value={focus} onChangeText={setFocus} placeholder={focusHint} />}

          {path === 'college' && schoolId && (
            <>
              <Text style={[T.h3, { marginBottom: 8 }]}>Where do you want to live?</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                <Chip label="🏫 Dorm" on={housing === 'dorm'} onPress={() => setHousing('dorm')} />
                <Chip label="🏢 Shared apartment" on={housing === 'apartment'} onPress={() => setHousing('apartment')} />
              </View>
            </>
          )}
          {path && path !== 'college' && <Text style={T.sub}>You’ll match with people looking to share an apartment.</Text>}

          {gender && effectiveHousing && (
            <RoomWithPicker gender={gender} value={roomWith} onChange={setRoomWith} housing={effectiveHousing} />
          )}
        </>
      )}

      {step === 2 && effectiveHousing === 'dorm' && (
        <>
          <Text style={[T.h3, { marginBottom: 8 }]}>Which semester do you start?</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 16 }}>
            {termOptions().map((t) => (
              <Chip key={termLabel(t)} label={termLabel(t)} on={!!term && termLabel(term) === termLabel(t)} onPress={() => setTerm(t)} />
            ))}
          </View>
          {college ? (
            <>
              <Text style={[T.h3, { marginBottom: 4 }]}>Dorms you want at {college.shortName}</Text>
              <Text style={[T.sub, { marginBottom: 12 }]}>Tap in order of preference, up to 5.</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {college.dorms.map((d) => {
                  const i = dorms.indexOf(d);
                  return <Chip key={d} label={i >= 0 ? `${i + 1}. ${d}` : d} on={i >= 0} onPress={() => toggleDorm(d)} />;
                })}
              </View>
            </>
          ) : (
            <Text style={T.sub}>We don’t have dorm info for your school yet. You’ll still match with others going there.</Text>
          )}
        </>
      )}

      {step === 2 && effectiveHousing === 'apartment' && (
        <>
          <Text style={[T.h3, { marginBottom: 8 }]}>Where do you want to live?</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 }}>
            {areaChoices.map((a) => (
              <Chip key={a} label={a} on={area === a} onPress={() => setArea(a)} />
            ))}
          </View>
          <Text style={[T.h3, { marginBottom: 8 }]}>Max rent you can pay per month (your share)</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 }}>
            {BUDGETS.map((b) => (
              <Chip key={b} label={`$${b}`} on={budget === b} onPress={() => setBudget(b)} />
            ))}
          </View>
          <Text style={[T.h3, { marginBottom: 8 }]}>When do you want to move in?</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {monthOptions().map((m) => (
              <Chip key={m} label={monthLabel(m)} on={moveIn === m} onPress={() => setMoveIn(m)} />
            ))}
          </View>
        </>
      )}

      {step === 3 && (
        <>
          <Text style={[T.h2, { marginBottom: 4 }]}>Your living style</Text>
          <Text style={[T.sub, { marginBottom: 14 }]}>Be honest: this is how we score your matches.</Text>
          {QUIZ.map((q) => (
            <View key={q.id} style={{ marginBottom: 14 }}>
              <Text style={[T.h3, { marginBottom: 8 }]}>{q.prompt}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {q.options.map((o, i) => (
                  <Chip key={o} label={o} on={answers[q.id] === i} onPress={() => setAnswers((a) => ({ ...a, [q.id]: i }))} />
                ))}
              </View>
            </View>
          ))}
        </>
      )}

      {step === 4 && (
        <>
          <Text style={[T.h2, { marginBottom: 4 }]}>Last step</Text>
          <Text style={[T.sub, { marginBottom: 16 }]}>
            🔒 Your phone number is private. It's only shared when YOU tap "Share my number" in a chat with someone you matched with.
          </Text>
          <Field label="Phone number (private)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="(985) 555-0123" />
          <Field label="Instagram (optional)" value={instagram} onChangeText={setInstagram} autoCapitalize="none" placeholder="@yourhandle" />
          <Field label="Bio" value={bio} onChangeText={setBio} multiline style={{ minHeight: 90, textAlignVertical: 'top' }} placeholder="What should a future roommate know about you?" />
        </>
      )}

      <View style={{ flexDirection: 'row', marginTop: 20 }}>
        {step > 0 && <Button title="Back" kind="ghost" onPress={() => setStep(step - 1)} style={{ flex: 1, marginRight: 10 }} />}
        <Button
          title={step === STEPS.length - 1 ? 'Next: get verified' : 'Next'}
          disabled={!canNext}
          onPress={() => (step === STEPS.length - 1 ? finish() : setStep(step + 1))}
          style={{ flex: 2 }}
        />
      </View>
    </ScrollView>
  );
}

// Who can be my roommate? Shared with the Me tab.
export function RoomWithPicker({
  gender,
  value,
  onChange,
  housing,
}: {
  gender: Gender;
  value: RoomWith;
  onChange: (v: RoomWith) => void;
  housing: HousingType;
}) {
  const same = GENDERS.find((g) => g.id === gender)!.plural;
  return (
    <>
      <Text style={[T.h3, { marginTop: 14, marginBottom: 8 }]}>Who can be your roommate?</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <Chip label={`${same} only`} on={value === 'same'} onPress={() => onChange('same')} />
        <Chip label="Any gender" on={value === 'any'} onPress={() => onChange('any')} />
      </View>
      <Text style={[T.sub, { marginBottom: 10 }]}>
        {housing === 'dorm'
          ? 'Most dorms are single-gender. Pick “Any gender” only if your school has gender-inclusive housing.'
          : 'Apartments can be any mix. You’ll only see people who are OK with you too.'}
      </Text>
    </>
  );
}
