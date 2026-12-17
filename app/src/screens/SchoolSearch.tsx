// "Which school?" picker: quick chips for the local schools, plus a search
// box over every US college, community college and trade school. If the
// search isn't sure, ROOMIE AI can figure out what the student meant. If the
// school truly isn't listed, the student adds it as a new school.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { COLLEGES, COLLEGE_AREA, OTHER_SCHOOLS, Path } from '../data/schools';
import {
  AiAnswer,
  CONFIDENT,
  DirSchool,
  SchoolMatch,
  addCustomSchool,
  askAi,
  loadDirectory,
  placeOf,
  searchSchools,
} from '../lib/collegeSearch';
import { aiMatchLive } from '../lib/payments';
import { C, Chip, T } from '../ui';

// The schools that already have full info in the app, as picker entries.
function localSchools(path: Path): DirSchool[] {
  if (path === 'college') {
    return COLLEGES.map((c) => {
      const [city, state = 'LA'] = (COLLEGE_AREA[c.id] ?? '').split(',').map((x) => x.trim());
      return { id: c.id, name: c.shortName, city, state, web: '', aliases: '', level: 1 };
    });
  }
  return OTHER_SCHOOLS.map((o) => ({ id: o.id, name: o.name, city: o.area, state: 'LA', web: o.url.replace(/^https?:\/\/(www\.)?/, ''), aliases: '', level: 2 }));
}

export default function SchoolSearch({
  path,
  picked,
  onPick,
}: {
  path: Path;
  picked: DirSchool | null;
  onPick: (s: DirSchool | null) => void;
}) {
  const [q, setQ] = useState('');
  const [list, setList] = useState<Awaited<ReturnType<typeof loadDirectory>> | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [ai, setAi] = useState(false);
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState<AiAnswer | null | 'none'>(null);
  const [debounced, setDebounced] = useState('');
  const started = useRef(false);

  const startLoading = () => {
    if (started.current) return;
    started.current = true;
    loadDirectory().then(setList).catch(() => setLoadError(true));
    aiMatchLive().then(setAi);
  };

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q), 120);
    setAnswer(null);
    return () => clearTimeout(t);
  }, [q]);

  const results: SchoolMatch[] = useMemo(
    () => (list && debounced.trim().length >= 2 ? searchSchools(list, debounced, { path, limit: 6 }) : []),
    [list, debounced, path],
  );
  const unsure = debounced.trim().length >= 3 && (results[0]?.score ?? 0) < CONFIDENT;

  const choose = (s: DirSchool) => {
    onPick(s);
    setQ('');
    setAnswer(null);
  };

  const addNew = async (name: string, place?: string) => {
    const s = await addCustomSchool(name, place, path === 'college' ? 1 : path === 'trade' ? 3 : 2);
    loadDirectory().then(setList).catch(() => {});
    choose(s);
  };

  const runAi = async () => {
    setAsking(true);
    const a = await askAi(q, results);
    setAsking(false);
    setAnswer(a ?? 'none');
  };

  if (picked) {
    return (
      <View style={{ backgroundColor: C.raised, borderColor: C.brand, borderWidth: 1, borderRadius: 14, padding: 12, marginBottom: 10, flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Text style={[T.body, { fontWeight: '800' }]}>✓ {picked.name}</Text>
          <Text style={T.sub}>
            {placeOf(picked) || 'Location not set'}
            {picked.added ? ' · new school' : ''}
          </Text>
        </View>
        <Pressable accessibilityRole="button" onPress={() => onPick(null)} style={{ paddingHorizontal: 12, paddingVertical: 8 }}>
          <Text style={{ color: C.gold, fontWeight: '700' }}>Change</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ marginBottom: 6 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {localSchools(path).map((s) => (
          <Chip key={s.id} label={s.name} onPress={() => choose(s)} />
        ))}
      </View>

      <Text style={[T.sub, { marginTop: 6, marginBottom: 6 }]}>Going somewhere else? Search any school in the US.</Text>
      <TextInput
        value={q}
        onChangeText={setQ}
        onFocus={startLoading}
        placeholder="Try “Bama”, “UT Austin” or “Ole Miss”"
        placeholderTextColor="#A8A2AD"
        autoCorrect={false}
        accessibilityLabel="Search schools"
        style={{ backgroundColor: C.card, borderColor: C.line, borderWidth: 1, borderRadius: 12, padding: 12, color: C.text, fontSize: 16 }}
      />

      {q.trim().length >= 2 && !list && !loadError && <ActivityIndicator color={C.gold} style={{ marginTop: 10 }} />}
      {loadError && <Text style={[T.sub, { color: C.bad, marginTop: 8 }]}>Couldn’t load the school list. You can still add your school below.</Text>}

      {results.map((s) => (
        <Pressable
          key={s.id}
          accessibilityRole="button"
          onPress={() => choose(s)}
          style={({ pressed }) => ({ paddingVertical: 10, paddingHorizontal: 4, borderBottomWidth: 1, borderBottomColor: C.line, opacity: pressed ? 0.6 : 1 })}
        >
          <Text style={[T.body, { fontWeight: '700' }]}>{s.name}</Text>
          <Text style={T.sub}>
            {placeOf(s)}
            {s.level === 2 ? ' · 2-year' : s.level === 3 ? ' · trade' : ''}
            {s.added ? ' · added by a student' : ''}
            {s.why ? ` · ${s.why}` : ''}
          </Text>
        </Pressable>
      ))}

      {unsure && ai && answer === null && (
        <Pressable accessibilityRole="button" onPress={runAi} disabled={asking} style={{ marginTop: 10, backgroundColor: C.raised, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: C.gold }}>
          {asking ? (
            <ActivityIndicator color={C.gold} />
          ) : (
            <Text style={{ color: C.gold, fontWeight: '800', textAlign: 'center' }}>✨ Not seeing it? Let ROOMIE AI find “{q.trim()}”</Text>
          )}
        </Pressable>
      )}

      {answer && answer !== 'none' && (
        <View style={{ marginTop: 10, backgroundColor: C.raised, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: C.gold }}>
          {answer.match ? (
            <>
              <Text style={T.body}>✨ Did you mean</Text>
              <Pressable accessibilityRole="button" onPress={() => choose(answer.match!)} style={{ paddingVertical: 8 }}>
                <Text style={[T.h3, { color: C.gold }]}>{answer.match.name}</Text>
                <Text style={T.sub}>{placeOf(answer.match)} · tap to pick</Text>
              </Pressable>
            </>
          ) : answer.newName ? (
            <>
              <Text style={T.body}>✨ That looks like {answer.newName}{answer.place ? ` (${answer.place})` : ''}. It isn’t in our list yet.</Text>
              <Pressable accessibilityRole="button" onPress={() => addNew(answer.newName!, answer.place)} style={{ paddingVertical: 8 }}>
                <Text style={{ color: C.gold, fontWeight: '800' }}>➕ Add {answer.newName} as a new school</Text>
              </Pressable>
            </>
          ) : null}
          {!!answer.note && <Text style={T.sub}>{answer.note}</Text>}
        </View>
      )}
      {answer === 'none' && <Text style={[T.sub, { marginTop: 8 }]}>ROOMIE AI couldn’t be reached. Pick from the list or add your school.</Text>}

      {q.trim().length >= 3 && (list || loadError) && (
        <Pressable accessibilityRole="button" onPress={() => addNew(q)} style={{ paddingVertical: 12 }}>
          <Text style={{ color: C.sub }}>
            Still not there? <Text style={{ color: C.gold, fontWeight: '700' }}>➕ Add “{q.trim()}” as a new school</Text>
          </Text>
          <Text style={[T.sub, { fontSize: 12 }]}>Classmates who add the same school will match with you.</Text>
        </Pressable>
      )}
    </View>
  );
}
