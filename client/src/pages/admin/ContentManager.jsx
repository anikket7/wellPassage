import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Pencil, Trash2 } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { adminApi } from '@/api/admin.api';
import { useToast } from '@/context/ToastContext';
import { Card, CardHeader, EmptyState, Skeleton } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';

export default function ContentManager() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [faqForm, setFaqForm] = useState({ question: '', answer: '', lang: 'en', order: 0 });
  const [editingId, setEditingId] = useState(null);

  const { data: faqs = [], isLoading: loadingFaqs } = useQuery({
    queryKey: ['admin-faqs'],
    queryFn: adminApi.getFaqs,
  });

  const { data: messages = [], isLoading: loadingMessages } = useQuery({
    queryKey: ['admin-contact-messages'],
    queryFn: adminApi.getContactMessages,
  });

  const saveFaqMutation = useMutation({
    mutationFn: () =>
      editingId ? adminApi.updateFaq(editingId, faqForm) : adminApi.createFaq(faqForm),
    onSuccess: () => {
      toast.success(editingId ? 'FAQ updated' : 'FAQ created');
      setEditingId(null);
      setFaqForm({ question: '', answer: '', lang: 'en', order: 0 });
      queryClient.invalidateQueries({ queryKey: ['admin-faqs'] });
    },
    onError: (err) => toast.error('Failed to save FAQ', err.response?.data?.message || err.message),
  });

  const deleteFaqMutation = useMutation({
    mutationFn: (id) => adminApi.deleteFaq(id),
    onSuccess: () => {
      toast.info('FAQ deleted');
      queryClient.invalidateQueries({ queryKey: ['admin-faqs'] });
    },
    onError: (err) => toast.error('Delete failed', err.response?.data?.message || err.message),
  });

  const msgStatusMutation = useMutation({
    mutationFn: ({ id, status }) => adminApi.updateContactStatus(id, status),
    onSuccess: () => {
      toast.success('Message updated');
      queryClient.invalidateQueries({ queryKey: ['admin-contact-messages'] });
    },
    onError: (err) => toast.error('Update failed', err.response?.data?.message || err.message),
  });

  return (
    <div className="space-y-6">
      <Helmet>
        <title>FAQs &amp; Inbox | {APP_NAME}</title>
      </Helmet>

      <div className="border-b border-line pb-5">
        <h1 className="font-display text-2xl font-bold text-ink">FAQs &amp; Contact Inbox</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Manage multilingual help entries and respond to patient or clinic inquiries.
        </p>
      </div>

      <Tabs defaultValue="faqs">
        <TabsList>
          <TabsTrigger value="faqs">FAQs ({faqs.length})</TabsTrigger>
          <TabsTrigger value="inbox">Contact Messages ({messages.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="faqs" className="mt-4 grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title={editingId ? 'Edit FAQ' : 'Add FAQ'} />
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveFaqMutation.mutate();
              }}
              className="space-y-4"
            >
              <Input
                label="Question"
                required
                value={faqForm.question}
                onChange={(e) => setFaqForm((f) => ({ ...f, question: e.target.value }))}
              />
              <Textarea
                label="Answer"
                required
                rows={3}
                value={faqForm.answer}
                onChange={(e) => setFaqForm((f) => ({ ...f, answer: e.target.value }))}
              />
              <div className="grid grid-cols-2 gap-3">
                <Select
                  label="Language"
                  value={faqForm.lang}
                  onChange={(e) => setFaqForm((f) => ({ ...f, lang: e.target.value }))}
                  options={[
                    { value: 'en', label: 'English' },
                    { value: 'hi', label: 'Hindi' },
                    { value: 'pa', label: 'Punjabi' },
                  ]}
                />
                <Input
                  label="Order"
                  type="number"
                  value={faqForm.order}
                  onChange={(e) => setFaqForm((f) => ({ ...f, order: Number(e.target.value) }))}
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" loading={saveFaqMutation.isPending}>
                  {editingId ? 'Save Changes' : 'Create FAQ'}
                </Button>
                {editingId ? (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setEditingId(null);
                      setFaqForm({ question: '', answer: '', lang: 'en', order: 0 });
                    }}
                  >
                    Cancel
                  </Button>
                ) : null}
              </div>
            </form>
          </Card>

          <Card>
            <CardHeader title="Published FAQs" />
            {loadingFaqs ? (
              <Skeleton className="h-40" />
            ) : faqs.length === 0 ? (
              <EmptyState title="No FAQs published yet" />
            ) : (
              <ul className="space-y-3">
                {faqs.map((faq) => (
                  <li
                    key={faq._id}
                    className="flex items-start justify-between gap-3 rounded-md border border-line bg-surface-muted p-3 text-sm"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant="neutral">{faq.lang}</Badge>
                        <strong className="text-ink">{faq.question}</strong>
                      </div>
                      <p className="mt-1 text-xs text-ink-muted">{faq.answer}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Edit FAQ ${faq.question}`}
                        onClick={() => {
                          setEditingId(faq._id);
                          setFaqForm({
                            question: faq.question,
                            answer: faq.answer,
                            lang: faq.lang || 'en',
                            order: faq.order || 0,
                          });
                        }}
                        className="rounded-md p-1.5 text-ink-muted hover:bg-surface-elevated hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-700"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete FAQ ${faq.question}`}
                        onClick={() => deleteFaqMutation.mutate(faq._id)}
                        className="rounded-md p-1.5 text-rose-700 hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-700 dark:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="inbox" className="mt-4 space-y-3">
          {loadingMessages ? (
            <Skeleton className="h-40" />
          ) : messages.length === 0 ? (
            <EmptyState title="No contact messages" />
          ) : (
            messages.map((m) => (
              <Card key={m._id} className="flex flex-wrap items-start justify-between gap-4 p-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display font-semibold text-ink">{m.subject}</h2>
                    <Badge variant={m.status === 'resolved' ? 'success' : 'info'}>{m.status}</Badge>
                  </div>
                  <p className="text-xs text-ink-muted">
                    From {m.name} ({m.email})
                  </p>
                  <p className="text-sm text-ink">{m.message}</p>
                </div>
                <div className="flex gap-2">
                  {m.status !== 'resolved' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => msgStatusMutation.mutate({ id: m._id, status: 'resolved' })}
                    >
                      Mark Resolved
                    </Button>
                  ) : null}
                </div>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
