import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { QUIZ, Answers } from '../data/quiz';
import { COLLEGES, HIGH_SCHOOLS, HighSchool, getCollege } from '../data/schools';
import { Term, termLabel, termOptions } from '../lib/season';
import { MyProfile, useStore } from '../lib/store';
import { Button, C, Chip, Field, T } from '../ui';

const STEPS = ['About you', 'College', 'Dorms', 'Lifestyle', 'Contact'];

export default function Onboarding() {
  const { saveProfile } = useStore();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [highSchool, setHighSchool] = useState<HighSchool | null>(null);
  const [collegeId, setCollegeId] = useState<string | null>(null);
  const [term, setTerm] = useState<Term | null>(null);
  const [major, setMajor] = useState('');
  const [dorms, setDorms] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Answers>({});
  const [phone, setPhone] = useState('');
  const [instagram, setInstagram] = useState('');
  const [bio, setBio] = useState('');

  const college = collegeId ? getCollege(collegeId) : undefined;
  const ageNum = parseInt(age, 10);
  const phoneDigits = phone.replace(/\D/g, '');

  const canNext = [
    name.trim().length > 0 && ageNum >= 17 && ageNum < 100 && !!highSchool,
    !!collegeId && !!term && major.trim().length > 0,
    dorms.length > 0,
    QUIZ.every((q) => answers[q.id] !== undefined),
    phoneDigits.length >= 10 && bio.trim().length > 0,
  ][step];

  const toggleDorm = (d: string) =>
    setDorms((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : cur.length >= 5 ? cur : [...cur, d]));

  const finish = () => {
    const p: MyProfile = {
      name: name.trim(),
      age: ageNum,
      highSchool: highSchool!,
      collegeId: collegeId!,
      term: term!,
      major: major.trim(),
      dorms,
      bio: bio.trim(),
      answers,
      phone: phone.trim(),
      instagram: instagram.trim().replace(/^@/, ''),
    };
    saveProfile(p);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 20, paddingTop: 56, paddingBottom: 40 }}>
      <Text style={[T.sub, { marginBottom: 4 }]}>
        Step {step + 1} of {STEPS.length} · {STEPS[step]}
      </Text>
      <View style={{ height: 6, backgroundColor: C.line, borderRadius: 3, marginBottom: 24 }}>
        <View style={{ height: 6, width: `${((step + 1) / STEPS.length) * 100}%`, backgroundColor: C.brand, borderRadius: 3 }} />
      </View>

      {step === 0 && (
        <>
          <Text style={[T.h1, { marginBottom: 6 }]}>Find your college roommate 🏠</Text>
          <Text style={[T.sub, { marginBottom: 20 }]}>Match with seniors from your area headed to the same school.</Text>
          <Field label="First name" value={name} onChangeText={setName} placeholder="Your first name" />
          <Field label="Age" value={age} onChangeText={setAge} keyboardType="number-pad" placeholder="17+" maxLength={2} />
          {age !== '' && ageNum < 17 && <Text style={{ color: C.brandDark, marginBottom: 10 }}>You must be 17 or older to join.</Text>}
          <Text style={[T.h3, { marginBottom: 8 }]}>High school</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {HIGH_SCHOOLS.map((h) => (
              <Chip key={h} label={h} on={highSchool === h} onPress={() => setHighSchool(h)} />
            ))}
          </View>
        </>
      )}

      {step === 1 && (
        <>
          <Text style={[T.h2, { marginBottom: 12 }]}>Where are you going?</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 16 }}>
            {COLLEGES.map((c) => (
              <Chip
                key={c.id}
                label={c.shortName}
                on={collegeId === c.id}
                onPress={() => {
                  setCollegeId(c.id);
                  setDorms([]);
                }}
              />
            ))}
          </View>
          <Text style={[T.h3, { marginBottom: 8 }]}>Which semester do you start?</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 16 }}>
            {termOptions().map((t) => (
              <Chip key={termLabel(t)} label={termLabel(t)} on={!!term && termLabel(term) === termLabel(t)} onPress={() => setTerm(t)} />
            ))}
          </View>
          <Field label="Major (or 'Undecided')" value={major} onChangeText={setMajor} placeholder="e.g. Nursing" />
        </>
      )}

      {step === 2 && college && (
        <>
          <Text style={[T.h2, { marginBottom: 4 }]}>Dorms you want at {college.shortName}</Text>
          <Text style={[T.sub, { marginBottom: 14 }]}>Tap in order of preference, up to 5. Your #1 pick is tapped first.</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {college.dorms.map((d) => {
              const i = dorms.indexOf(d);
              return <Chip key={d} label={i >= 0 ? `${i + 1}. ${d}` : d} on={i >= 0} onPress={() => toggleDorm(d)} />;
            })}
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
          title={step === STEPS.length - 1 ? 'Start matching' : 'Next'}
          disabled={!canNext}
          onPress={() => (step === STEPS.length - 1 ? finish() : setStep(step + 1))}
          style={{ flex: 2 }}
        />
      </View>
    </ScrollView>
  );
}
