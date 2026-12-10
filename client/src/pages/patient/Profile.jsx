import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Plus, Trash2 } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { formatDate } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { patientApi } from '@/api/patient.api';
import { vitalsApi } from '@/api/vitals.api';
import { useToast } from '@/context/ToastContext';
import { Card, CardHeader, Skeleton } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';

const VITAL_OPTIONS = [
  { value: 'sugar', label: 'Blood Sugar (mg/dL)', unit: 'mg/dL' },
  { value: 'bp', label: 'Blood Pressure (mmHg)', unit: 'mmHg' },
  { value: 'weight', label: 'Weight (kg)', unit: 'kg' },
  { value: 'spo2', label: 'SpO2 (%)', unit: '%' },
  { value: 'heart_rate', label: 'Heart Rate (bpm)', unit: 'bpm' },
];

export default function PatientProfile() {
  const { logout } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['patient-profile'],
    queryFn: patientApi.getProfile,
  });

  const [vitalType, setVitalType] = useState('sugar');
  const { data: vitals = [] } = useQuery({
    queryKey: ['patient-vitals', vitalType],
    queryFn: () => vitalsApi.list({ type: vitalType }),
  });

  const [form, setForm] = useState({
    name: '',
    phone: '',
    gender: '',
    bloodGroup: '',
    heightCm: '',
    weightKg: '',
    allergies: '',
    chronicConditions: '',
    city: '',
    state: '',
    abhaNumber: '',
  });

  const [memberForm, setMemberForm] = useState({ name: '', relation: '', gender: 'other' });
  const [vitalValue, setVitalValue] = useState('');
  const [vitalDiastolic, setVitalDiastolic] = useState('');
  const [vitalNote, setVitalNote] = useState('');

  useEffect(() => {
    if (!data) return;
    const { user, profile } = data;
    setForm({
      name: user?.name || '',
      phone: user?.phone || '',
      gender: profile?.gender || '',
      bloodGroup: profile?.bloodGroup || '',
      heightCm: profile?.heightCm ?? '',
      weightKg: profile?.weightKg ?? '',
      allergies: (profile?.allergies || []).join(', '),
      chronicConditions: (profile?.chronicConditions || []).join(', '),
      city: profile?.address?.city || '',
      state: profile?.address?.state || '',
      abhaNumber: profile?.abhaNumber || '',
    });
  }, [data]);

  const saveProfileMutation = useMutation({
    mutationFn: () =>
      patientApi.updateProfile({
        name: form.name,
        phone: form.phone,
        gender: form.gender,
        bloodGroup: form.bloodGroup,
        heightCm: form.heightCm ? Number(form.heightCm) : null,
        weightKg: form.weightKg ? Number(form.weightKg) : null,
        allergies: form.allergies
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        chronicConditions: form.chronicConditions
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        address: { city: form.city, state: form.state },
        abhaNumber: form.abhaNumber,
      }),
    onSuccess: () => {
      toast.success('Profile saved');
      queryClient.invalidateQueries({ queryKey: ['patient-profile'] });
    },
    onError: (err) => toast.error('Save failed', err.response?.data?.message || err.message),
  });

  const addMemberMutation = useMutation({
    mutationFn: () => patientApi.addFamilyMember(memberForm),
    onSuccess: () => {
      toast.success('Family member added');
      setMemberForm({ name: '', relation: '', gender: 'other' });
      queryClient.invalidateQueries({ queryKey: ['patient-profile'] });
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: (id) => patientApi.deleteFamilyMember(id),
    onSuccess: () => {
      toast.info('Family member removed');
      queryClient.invalidateQueries({ queryKey: ['patient-profile'] });
    },
  });

  const addVitalMutation = useMutation({
    mutationFn: () => {
      const opt = VITAL_OPTIONS.find((v) => v.value === vitalType);
      const value =
        vitalType === 'bp'
          ? { systolic: Number(vitalValue), diastolic: Number(vitalDiastolic) }
          : Number(vitalValue);
      return vitalsApi.create({
        type: vitalType,
        value,
        unit: opt?.unit || '',
        note: vitalNote,
      });
    },
    onSuccess: () => {
      toast.success('Vital recorded');
      setVitalValue('');
      setVitalDiastolic('');
      setVitalNote('');
      queryClient.invalidateQueries({ queryKey: ['patient-vitals'] });
      queryClient.invalidateQueries({ queryKey: ['patient-dashboard'] });
    },
  });

  if (isLoading) return <Skeleton className="h-96" />;

  const chartData = vitals.map((v) => ({
    date: formatDate(v.measuredAt),
    value: typeof v.value === 'object' ? v.value.systolic : v.value,
    diastolic: typeof v.value === 'object' ? v.value.diastolic : undefined,
  }));

  const familyMembers = data?.profile?.familyMembers || [];

  return (
    <div className="space-y-6">
      <Helmet>
        <title>Profile &amp; Vitals | {APP_NAME}</title>
      </Helmet>

      <h1 className="font-display text-2xl font-bold text-ink border-b border-line pb-5">
        Patient Profile, Family &amp; Vitals
      </h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Personal Health Profile" />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveProfileMutation.mutate();
            }}
            className="space-y-4"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Full Name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
              <Input
                label="Phone"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
              <Select
                label="Gender"
                value={form.gender}
                onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value }))}
                options={[
                  { value: '', label: 'Select...' },
                  { value: 'male', label: 'Male' },
                  { value: 'female', label: 'Female' },
                  { value: 'other', label: 'Other' },
                ]}
              />
              <Select
                label="Blood Group"
                value={form.bloodGroup}
                onChange={(e) => setForm((f) => ({ ...f, bloodGroup: e.target.value }))}
                options={[
                  { value: '', label: 'Select...' },
                  ...['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((b) => ({
                    value: b,
                    label: b,
                  })),
                ]}
              />
              <Input
                label="Height (cm)"
                type="number"
                value={form.heightCm}
                onChange={(e) => setForm((f) => ({ ...f, heightCm: e.target.value }))}
              />
              <Input
                label="Weight (kg)"
                type="number"
                value={form.weightKg}
                onChange={(e) => setForm((f) => ({ ...f, weightKg: e.target.value }))}
              />
              <Input
                label="City"
                value={form.city}
                onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
              />
              <Input
                label="State"
                value={form.state}
                onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}
              />
            </div>

            <Input
              label="Known Allergies (comma-separated)"
              placeholder="Penicillin, Peanuts"
              value={form.allergies}
              onChange={(e) => setForm((f) => ({ ...f, allergies: e.target.value }))}
            />
            <Input
              label="Chronic Conditions (comma-separated)"
              placeholder="Type 2 Diabetes, Hypertension"
              value={form.chronicConditions}
              onChange={(e) => setForm((f) => ({ ...f, chronicConditions: e.target.value }))}
            />
            <Input
              label="ABHA Number (optional, stored only)"
              value={form.abhaNumber}
              onChange={(e) => setForm((f) => ({ ...f, abhaNumber: e.target.value }))}
            />

            <Button type="submit" loading={saveProfileMutation.isPending}>
              Save Profile
            </Button>
          </form>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Family Members"
              description="Book consultations or store records for dependents."
            />
            {familyMembers.length > 0 ? (
              <ul className="mb-4 space-y-2">
                {familyMembers.map((m) => (
                  <li
                    key={m._id}
                    className="flex items-center justify-between rounded-md border border-line bg-surface-muted px-3 py-2 text-sm text-ink"
                  >
                    <span>
                      <strong>{m.name}</strong> ({m.relation})
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove ${m.name}`}
                      onClick={() => removeMemberMutation.mutate(m._id)}
                      className="rounded p-1 text-rose-700 hover:bg-surface-elevated dark:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!memberForm.name || !memberForm.relation) return;
                addMemberMutation.mutate();
              }}
              className="grid gap-3 sm:grid-cols-3 items-end"
            >
              <Input
                label="Name"
                value={memberForm.name}
                onChange={(e) => setMemberForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
              <Input
                label="Relation"
                placeholder="Mother, Son..."
                value={memberForm.relation}
                onChange={(e) => setMemberForm((f) => ({ ...f, relation: e.target.value }))}
                required
              />
              <Button type="submit" loading={addMemberMutation.isPending}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add</span>
              </Button>
            </form>
          </Card>

          <Card>
            <CardHeader title="Health Vitals Tracker" />
            <div className="mb-4 flex flex-wrap gap-3 items-end">
              <div className="w-56">
                <Select
                  label="Metric"
                  options={VITAL_OPTIONS}
                  value={vitalType}
                  onChange={(e) => setVitalType(e.target.value)}
                />
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!vitalValue) return;
                  addVitalMutation.mutate();
                }}
                className="flex flex-wrap gap-2 items-end flex-1"
              >
                <Input
                  label={vitalType === 'bp' ? 'Systolic' : 'Value'}
                  type="number"
                  value={vitalValue}
                  onChange={(e) => setVitalValue(e.target.value)}
                  className="w-28"
                  required
                />
                {vitalType === 'bp' ? (
                  <Input
                    label="Diastolic"
                    type="number"
                    value={vitalDiastolic}
                    onChange={(e) => setVitalDiastolic(e.target.value)}
                    className="w-28"
                    required
                  />
                ) : null}
                <Button type="submit" size="sm" loading={addVitalMutation.isPending}>
                  Log
                </Button>
              </form>
            </div>

            {chartData.length > 0 ? (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#d5dcd9" />
                    <XAxis dataKey="date" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Line type="monotone" dataKey="value" stroke="#0f6a62" strokeWidth={2} />
                    {vitalType === 'bp' ? (
                      <Line type="monotone" dataKey="diastolic" stroke="#9a4d12" strokeWidth={2} />
                    ) : null}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-ink-muted">Log readings above to see your trend chart.</p>
            )}
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader
          title="Privacy & Data Controls (DPDP Act 2023)"
          description="Download a copy of your profile, records metadata, and appointments—or permanently anonymize your account."
        />
        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            onClick={async () => {
              const blob = await patientApi.exportData();
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'wellpassage-my-data.json';
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download My Data</span>
          </Button>
          <Button variant="danger" onClick={() => setConfirmDeleteAccount(true)}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Delete My Account</span>
          </Button>
        </div>
      </Card>

      <Dialog
        open={confirmDeleteAccount}
        onOpenChange={setConfirmDeleteAccount}
        title="Permanently delete and anonymize your account?"
        description="This removes all uploaded medical files, vector chunks, vitals, and revokes active consents."
      >
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmDeleteAccount(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              await patientApi.deleteAccount();
              toast.info('Account deleted and anonymized');
              await logout();
            }}
          >
            Confirm Account Deletion
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
