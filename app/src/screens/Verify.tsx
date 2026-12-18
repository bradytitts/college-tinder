import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { HIGH_SCHOOL_EMAIL_DOMAINS, isSchoolEmail } from '../data/schools';
import { useStore } from '../lib/store';
import { Button, C, Card, Field, T } from '../ui';

// Verification has three levels:
//  1. Phone (required to use the app): a 6-digit code by text message.
//  2. High school email: a 6-digit code sent to the student's school email.
//  3. ID check: photo of a student ID or college acceptance letter plus a
//     selfie, reviewed by a person.
// "Verified" badge = phone + (school email or ID check).
//
// DEMO: no texts or emails are sent. The code is shown on screen instead.
// Before launch: send texts with Twilio Verify (or Supabase phone auth),
// send email codes from the backend, and build a review queue for IDs.

const newCode = () => String(Math.floor(100000 + Math.random() * 900000));

export default function Verify({
  onDone,
  onPhoneConfirmed,
  required,
}: {
  onDone: () => void;
  onPhoneConfirmed?: () => void;
  required?: boolean;
}) {
  const store = useStore();
  const v = store.verification;

  const [phoneCode, setPhoneCode] = useState<string | null>(null);
  const [phoneInput, setPhoneInput] = useState('');
  const [email, setEmail] = useState(v.schoolEmail);
  const [emailCode, setEmailCode] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [error, setError] = useState('');

  const emailOk = isSchoolEmail(email);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 20, paddingTop: 56, paddingBottom: 40 }}>
      <Text style={[T.h1, { marginBottom: 6 }]}>Get verified 🛡️</Text>
      <Text style={[T.sub, { marginBottom: 18 }]}>
        Verification keeps ROOMIE safe: everyone you see is a real student from your area, not a scammer or fake account.
      </Text>

      {/* 1. Phone */}
      <Card style={{ borderColor: v.phone ? C.good : C.line }}>
        <Text style={T.h3}>1. Phone number {v.phone ? '✓' : '(required)'}</Text>
        {v.phone ? (
          <Text style={[T.sub, { color: C.good, marginTop: 4 }]}>Confirmed</Text>
        ) : !phoneCode ? (
          <>
            <Text style={[T.sub, { marginVertical: 8 }]}>We’ll text a 6-digit code to {store.me?.phone}.</Text>
            <Button title="Text me a code" onPress={() => setPhoneCode(newCode())} />
          </>
        ) : (
          <>
            <DemoCode code={phoneCode} />
            <Field label="Code" value={phoneInput} onChangeText={setPhoneInput} keyboardType="number-pad" maxLength={6} placeholder="123456" />
            <Button
              title="Confirm"
              onPress={() => {
                if (phoneInput === phoneCode) {
                  onPhoneConfirmed?.();
                  store.verifyPhone();
                  setError('');
                } else setError('That code doesn’t match. Try again.');
              }}
            />
          </>
        )}
      </Card>

      {/* 2. School email */}
      <Card style={{ borderColor: v.school ? C.good : C.line }}>
        <Text style={T.h3}>2. High school email {v.school ? '✓' : ''}</Text>
        {v.school ? (
          <Text style={[T.sub, { color: C.good, marginTop: 4 }]}>Confirmed: {v.schoolEmail}</Text>
        ) : !emailCode ? (
          <>
            <Text style={[T.sub, { marginVertical: 8 }]}>
              Use the email you sign in to your school Chromebook with. We’ll send a code there.
            </Text>
            <Field label="School email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder={`you@${HIGH_SCHOOL_EMAIL_DOMAINS[0]}`} />
            {email.includes('@') && !emailOk && (
              <Text style={{ color: C.bad, marginBottom: 8 }}>That doesn’t look like a school email. Use your school account, or try the ID check below.</Text>
            )}
            <Button title="Email me a code" disabled={!emailOk} onPress={() => setEmailCode(newCode())} />
          </>
        ) : (
          <>
            <DemoCode code={emailCode} />
            <Field label="Code" value={emailInput} onChangeText={setEmailInput} keyboardType="number-pad" maxLength={6} placeholder="123456" />
            <Button
              title="Confirm"
              onPress={() => {
                if (emailInput === emailCode) {
                  store.verifySchoolEmail(email.trim().toLowerCase());
                  setError('');
                } else setError('That code doesn’t match. Try again.');
              }}
            />
            <Text style={[T.sub, { marginTop: 8 }]}>
              No email? Some schools block emails from outside senders. Check spam, or use the ID check instead.
            </Text>
          </>
        )}
      </Card>

      {/* 3. ID check */}
      <Card style={{ borderColor: v.id === 'approved' ? C.good : C.line }}>
        <Text style={T.h3}>3. ID check {v.id === 'approved' ? '✓' : ''}</Text>
        {v.id === 'approved' ? (
          <Text style={[T.sub, { color: C.good, marginTop: 4 }]}>Approved</Text>
        ) : v.id === 'pending' ? (
          <>
            <Text style={[T.sub, { marginVertical: 8 }]}>Submitted. A person on our team reviews it, usually within 24 hours.</Text>
            <Button title="(Demo) Approve now" kind="ghost" onPress={store.approveIdDemo} />
          </>
        ) : (
          <>
            <Text style={[T.sub, { marginVertical: 8 }]}>
              Take a photo of your student ID or your college acceptance letter, plus a selfie. A real person checks that they match. Photos are
              deleted after review.
            </Text>
            <Button title="📷 Take photos" kind="ghost" onPress={store.submitId} />
          </>
        )}
      </Card>

      {!!error && <Text style={{ color: C.bad, marginBottom: 10 }}>{error}</Text>}

      <Text style={[T.sub, { marginBottom: 14 }]}>
        You get the gold ✓ Verified badge with your phone plus a school email or ID check. Verified profiles get more matches.
      </Text>
      <Button title={v.phone ? 'Done' : required ? 'Confirm your phone to continue' : 'Close'} disabled={required && !v.phone} onPress={onDone} kind="gold" />
    </ScrollView>
  );
}

function DemoCode({ code }: { code: string }) {
  return (
    <View style={{ backgroundColor: C.raised, borderRadius: 10, padding: 10, marginVertical: 10 }}>
      <Text style={T.sub}>
        Demo mode, nothing was sent. Your code is <Text style={{ color: C.gold, fontWeight: '800' }}>{code}</Text>
      </Text>
    </View>
  );
}
