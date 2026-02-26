import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Loader2, Star } from 'lucide-react';
import { toast } from 'sonner';
import { useListMyWishes, useAddWish } from '../hooks/useQueries';
import { WishStatus } from '../backend';
import StarBadge from '../components/StarBadge';

export default function ChildWishlistTab() {
  return (
    <div className="space-y-6">
      <AddWishForm />
      <MyWishesList />
    </div>
  );
}

// ── Add Wish Form ─────────────────────────────────────────────────────────────

function AddWishForm() {
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const addWish = useAddWish();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const parsedPrice = parseInt(price, 10);

    if (!trimmedTitle) {
      toast.error('Please enter a wish title');
      return;
    }
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      toast.error('Please enter a valid star price (greater than 0)');
      return;
    }

    try {
      await addWish.mutateAsync({ title: trimmedTitle, price: BigInt(parsedPrice) });
      toast.success('Wish submitted! ⭐ Your parent will review it.');
      setTitle('');
      setPrice('');
    } catch (err: unknown) {
      toast.error('Failed to submit wish', { description: extractMsg(err) });
    }
  };

  return (
    <Card className="shadow-card border-border bg-gradient-to-br from-sun-100 to-tangerine-100">
      <CardHeader className="pb-3">
        <CardTitle className="text-xl font-display flex items-center gap-2">
          ✨ Make a Wish
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="wish-title" className="font-semibold text-foreground">
              What do you wish for?
            </Label>
            <Input
              id="wish-title"
              placeholder="e.g. New bicycle, Video game…"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={addWish.isPending}
              className="rounded-xl"
              maxLength={100}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="wish-price" className="font-semibold text-foreground">
              How many ⭐ stars should it cost?
            </Label>
            <Input
              id="wish-price"
              type="number"
              placeholder="e.g. 50"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              disabled={addWish.isPending}
              className="rounded-xl"
              min={1}
              max={9999}
            />
          </div>
          <Button
            type="submit"
            disabled={addWish.isPending || !title.trim() || !price}
            className="w-full rounded-2xl font-bold"
          >
            {addWish.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Submitting…
              </>
            ) : (
              <>
                <Star className="w-4 h-4 mr-2" /> Submit Wish
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

// ── My Wishes List ────────────────────────────────────────────────────────────

function MyWishesList() {
  const { data: wishes, isLoading } = useListMyWishes();

  const pendingWishes = wishes?.filter((w) => w.status === WishStatus.Pending) ?? [];
  const approvedWishes = wishes?.filter((w) => w.status === WishStatus.Approved) ?? [];
  const rejectedWishes = wishes?.filter((w) => w.status === WishStatus.Rejected) ?? [];

  if (isLoading) {
    return (
      <Card className="shadow-card border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-xl font-display">⭐ My Wishes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-14 w-full rounded-xl" />
        </CardContent>
      </Card>
    );
  }

  if (!wishes || wishes.length === 0) {
    return (
      <Card className="shadow-card border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-xl font-display">⭐ My Wishes</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm text-center py-4">
            No wishes yet. Make your first wish above! 🌟
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-card border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-xl font-display flex items-center gap-2">
          ⭐ My Wishes
          <Badge className="ml-1 bg-primary text-primary-foreground rounded-full">
            {wishes.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {pendingWishes.length > 0 && (
          <WishGroup label="⏳ Pending" wishes={pendingWishes} />
        )}
        {approvedWishes.length > 0 && (
          <WishGroup label="✅ Approved" wishes={approvedWishes} />
        )}
        {rejectedWishes.length > 0 && (
          <WishGroup label="❌ Rejected" wishes={rejectedWishes} />
        )}
      </CardContent>
    </Card>
  );
}

type WishItem = {
  wishId: bigint;
  title: string;
  price: bigint;
  status: WishStatus;
};

function WishGroup({ label, wishes }: { label: string; wishes: WishItem[] }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground px-1">
        {label}
      </p>
      {wishes.map((wish) => (
        <div
          key={wish.wishId.toString()}
          className="flex items-center justify-between gap-3 bg-secondary rounded-2xl px-4 py-3"
        >
          <div className="flex-1 min-w-0">
            <p className="font-bold text-foreground truncate">{wish.title}</p>
            <StarBadge count={wish.price} size="sm" className="text-muted-foreground" />
          </div>
          <WishStatusBadge status={wish.status} />
        </div>
      ))}
    </div>
  );
}

function WishStatusBadge({ status }: { status: WishStatus }) {
  const config: Record<WishStatus, { label: string; className: string }> = {
    [WishStatus.Pending]: {
      label: '⏳ Pending',
      className: 'bg-sun-200 text-foreground border-sun-300',
    },
    [WishStatus.Approved]: {
      label: '✅ Approved',
      className: 'bg-leaf-100 text-accent-foreground border-leaf-200',
    },
    [WishStatus.Rejected]: {
      label: '❌ Rejected',
      className: 'bg-destructive/10 text-destructive border-destructive/20',
    },
  };
  const { label, className } = config[status];
  return (
    <Badge variant="outline" className={`rounded-xl font-semibold text-xs shrink-0 ${className}`}>
      {label}
    </Badge>
  );
}

function extractMsg(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  const match = msg.match(/Reject text: (.+)/);
  if (match) return match[1].slice(0, 120);
  return msg.slice(0, 120);
}
