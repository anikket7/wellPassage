import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { APP_NAME } from '@/lib/constants';
import { doctorsApi } from '@/api/doctors.api';
import { publicApi } from '@/api/public.api';
import { useToast } from '@/context/ToastContext';
import { Card, CardHeader, Skeleton } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input, Textarea } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { FileDropzone } from '@/components/shared/FileDropzone';

export default function DoctorProfileSettings() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['doctor-my-profile'],
    queryFn: doctorsApi.getMyProfile,
  });

  const { data: specializations = [] } = useQuery({
    queryKey: ['public-specializations'],
    queryFn: publicApi.getSpecializations,
  });

  const [form, setForm] = useState({
    name: '',
    phone: '',
    specialization: 'General Medicine',
    licenseNumber: '',
    registrationCouncil: '',
    experienceYears: 0,
    qualifications: '',
    languages: 'English, Hindi',
    consultationFee: 500,
    hospitalAffiliation: '',
    bio: '',
  });
  const [docFiles, setDocFiles] = useState([]);

  useEffect(() => {
    if (!data) return;
    const { user, profile } = data;
    setForm({
      name: user?.name || '',
      phone: user?.phone || '',
      specialization: profile?.specialization || 'General Medicine',
      licenseNumber: profile?.licenseNumber || '',
      registrationCouncil: profile?.registrationCouncil || '',
      experienceYears: profile?.experienceYears ?? 0,
      qualifications: (profile?.qualifications || []).join(', '),
      languages: (profile?.languages || []).join(', '),
      consultationFee: profile?.consultationFee ?? 500,
      hospitalAffiliation: profile?.hospitalAffiliation || '',
      bio: profile?.bio || '',
    });
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      doctorsApi.updateMyProfile({
        name: form.name,
        phone: form.phone,
        specialization: form.specialization,
        licenseNumber: form.licenseNumber,
        registrationCouncil: form.registrationCouncil,
        experienceYears: Number(form.experienceYears),
        qualifications: form.qualifications
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        languages: form.languages
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        consultationFee: Number(form.consultationFee),
        hospitalAffiliation: form.hospitalAffiliation,
        bio: form.bio,
      }),
    onSuccess: () => {
      toast.success('Profile updated');
      queryClient.invalidateQueries({ queryKey: ['doctor-my-profile'] });
    },
    onError: (err) => toast.error('Update failed', err.response?.data?.message || err.message),
  });

  const uploadDocsMutation = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      docFiles.forEach((f) => fd.append('files', f));
      return doctorsApi.uploadDocuments(fd);
    },
    onSuccess: () => {
      toast.success('Verification documents uploaded');
      setDocFiles([]);
      queryClient.invalidateQueries({ queryKey: ['doctor-my-profile'] });
    },
    onError: (err) => toast.error('Upload failed', err.response?.data?.message || err.message),
  });

  if (isLoading) return <Skeleton className="h-96" />;

  const profile = data?.profile;
  const badgeVariant =
    profile?.verificationStatus === 'approved'
      ? 'success'
      : profile?.verificationStatus === 'rejected'
        ? 'danger'
        : 'warning';

  return (
    <div className="space-y-6">
      <Helmet>
        <title>Doctor Profile &amp; KYC | {APP_NAME}</title>
      </Helmet>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
        <h1 className="font-display text-2xl font-bold text-ink">
          Doctor Profile &amp; Verification
        </h1>
        <Badge variant={badgeVariant}>Status: {profile?.verificationStatus}</Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Clinical & Practice Details" />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveMutation.mutate();
            }}
            className="space-y-4"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Full Name"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
              <Input
                label="Phone"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
              <Select
                label="Specialization"
                value={form.specialization}
                onChange={(e) => setForm((f) => ({ ...f, specialization: e.target.value }))}
                options={specializations.map((s) => ({ value: s.name, label: s.name }))}
              />
              <Input
                label="Consultation Fee (INR)"
                type="number"
                required
                value={form.consultationFee}
                onChange={(e) => setForm((f) => ({ ...f, consultationFee: e.target.value }))}
              />
              <Input
                label="Medical License / Registration No."
                value={form.licenseNumber}
                onChange={(e) => setForm((f) => ({ ...f, licenseNumber: e.target.value }))}
              />
              <Input
                label="Registration Council"
                placeholder="NMC / State Medical Council"
                value={form.registrationCouncil}
                onChange={(e) => setForm((f) => ({ ...f, registrationCouncil: e.target.value }))}
              />
              <Input
                label="Experience (Years)"
                type="number"
                value={form.experienceYears}
                onChange={(e) => setForm((f) => ({ ...f, experienceYears: e.target.value }))}
              />
              <Input
                label="Hospital Affiliation"
                value={form.hospitalAffiliation}
                onChange={(e) => setForm((f) => ({ ...f, hospitalAffiliation: e.target.value }))}
              />
            </div>

            <Input
              label="Qualifications (comma-separated)"
              placeholder="MBBS, MD (Medicine), DM (Cardiology)"
              value={form.qualifications}
              onChange={(e) => setForm((f) => ({ ...f, qualifications: e.target.value }))}
            />
            <Input
              label="Languages Spoken (comma-separated)"
              placeholder="English, Hindi, Punjabi"
              value={form.languages}
              onChange={(e) => setForm((f) => ({ ...f, languages: e.target.value }))}
            />
            <Textarea
              label="Short Bio"
              rows={3}
              value={form.bio}
              onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
            />

            <Button type="submit" loading={saveMutation.isPending}>
              Save Profile
            </Button>
          </form>
        </Card>

        <Card>
          <CardHeader
            title="License Verification Documents"
            description="Upload registration certificate (PDF/JPG/PNG)."
          />
          <div className="space-y-4">
            <FileDropzone
              files={docFiles}
              onChange={setDocFiles}
              uploading={uploadDocsMutation.isPending}
            />
            <Button
              disabled={!docFiles.length}
              loading={uploadDocsMutation.isPending}
              onClick={() => uploadDocsMutation.mutate()}
              className="w-full"
            >
              Upload Documents
            </Button>

            {profile?.documents?.length ? (
              <div className="border-t border-line pt-3">
                <p className="mb-2 text-xs font-semibold text-ink-muted">Uploaded Proofs</p>
                <ul className="space-y-1 text-xs">
                  {profile.documents.map((d, i) => (
                    <li key={i} className="truncate text-ink">
                      &bull; {d.title}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </Card>
      </div>
    </div>
  );
}
