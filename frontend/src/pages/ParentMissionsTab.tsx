import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Principal } from '@dfinity/principal';
import { useTasks, useChildren, useCreateTask } from '../hooks/useQueries';
import { TaskStatus } from '../backend';
import StarBadge from '../components/StarBadge';

type StatusFilter = 'all' | 'Open' | 'Submitted' | 'Approved' | 'Rejected';

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'Open', label: 'Available' },
  { value: 'Submitted', label: 'Submitted' },
  { value: 'Approved', label: 'Approved' },
  { value: 'Rejected', label: 'Rejected' },
];

export default function ParentMissionsTab() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  return (
    <div className="space-y-6">
      <TasksList statusFilter={statusFilter} onFilterChange={setStatusFilter} />
      <CreateTaskForm />
    </div>
  );
}

// ── Tasks List ────────────────────────────────────────────────────────────────

function TasksList({
  statusFilter,
  onFilterChange,
}: {
  statusFilter: StatusFilter;
  onFilterChange: (v: StatusFilter) => void;
}) {
  const { data: tasks, isLoading } = useTasks();
  const { data: children } = useChildren();

  const getChildName = (principal: Principal) => {
    const child = children?.find((c) => c.principal.toString() === principal.toString());
    return child?.displayName ?? principal.toString().slice(0, 8) + '…';
  };

  const filteredTasks =
    statusFilter === 'all'
      ? tasks ?? []
      : tasks?.filter((t) => t.status === (TaskStatus[statusFilter as keyof typeof TaskStatus])) ?? [];

  return (
    <Card className="shadow-card border-border">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <CardTitle className="text-xl font-display flex items-center gap-2">
            📋 Family Tasks
          </CardTitle>
          <Select value={statusFilter} onValueChange={(v) => onFilterChange(v as StatusFilter)}>
            <SelectTrigger className="w-36 rounded-xl text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_FILTERS.map((f) => (
                <SelectItem key={f.value} value={f.value}>
                  {f.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
          </div>
        ) : filteredTasks.length === 0 ? (
          <p className="text-muted-foreground text-sm text-center py-4">
            No tasks found. Create one below! 🌟
          </p>
        ) : (
          <div className="space-y-3">
            {filteredTasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between gap-3 bg-secondary rounded-2xl px-4 py-3"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-foreground truncate">{task.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {getChildName(task.assignedChild)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StarBadge count={task.starReward} size="sm" />
                  <TaskStatusBadge status={task.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const config: Record<TaskStatus, { label: string; className: string }> = {
    [TaskStatus.Open]: { label: '🟢 Available', className: 'bg-leaf-100 text-foreground border-leaf-200' },
    [TaskStatus.Submitted]: { label: '⏳ Submitted', className: 'bg-sun-200 text-foreground border-sun-300' },
    [TaskStatus.Approved]: { label: '✅ Approved', className: 'bg-leaf-100 text-accent-foreground border-leaf-200' },
    [TaskStatus.Rejected]: { label: '❌ Rejected', className: 'bg-destructive/10 text-destructive border-destructive/20' },
  };
  const { label, className } = config[status];
  return (
    <Badge variant="outline" className={`rounded-xl font-semibold text-xs ${className}`}>
      {label}
    </Badge>
  );
}

// ── Create Task Form ──────────────────────────────────────────────────────────

function CreateTaskForm() {
  const { data: children } = useChildren();
  const createTask = useCreateTask();

  const [title, setTitle] = useState('');
  const [starReward, setStarReward] = useState('');
  const [selectedChild, setSelectedChild] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Please enter a task title');
      return;
    }
    if (!starReward || Number(starReward) < 1) {
      toast.error('Star reward must be at least 1');
      return;
    }
    if (!selectedChild) {
      toast.error('Please select a child');
      return;
    }

    try {
      const taskId = await createTask.mutateAsync({
        title: title.trim(),
        starReward: BigInt(starReward),
        assignedChild: Principal.fromText(selectedChild),
      });
      toast.success(`Task "${title}" created! (${taskId})`);
      setTitle('');
      setStarReward('');
      setSelectedChild('');
    } catch (err: unknown) {
      toast.error('Failed to create task', { description: extractMsg(err) });
    }
  };

  return (
    <Card className="shadow-card border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-xl font-display flex items-center gap-2">
          <Plus className="w-5 h-5 text-primary" /> Create Task
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="taskTitle" className="font-semibold">
              Task Title
            </Label>
            <Input
              id="taskTitle"
              placeholder="e.g. Clean your room"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-xl"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="starReward" className="font-semibold">
                ⭐ Star Reward
              </Label>
              <Input
                id="starReward"
                type="number"
                min="1"
                placeholder="e.g. 5"
                value={starReward}
                onChange={(e) => setStarReward(e.target.value)}
                className="rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label className="font-semibold">Assign To</Label>
              <Select value={selectedChild} onValueChange={setSelectedChild}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="Select child" />
                </SelectTrigger>
                <SelectContent>
                  {children?.map((child) => (
                    <SelectItem
                      key={child.principal.toString()}
                      value={child.principal.toString()}
                    >
                      {child.displayName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button
            type="submit"
            disabled={createTask.isPending}
            className="w-full rounded-2xl font-bold"
          >
            {createTask.isPending ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : null}
            Create Task
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function extractMsg(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  const match = msg.match(/Reject text: (.+)/);
  if (match) return match[1].slice(0, 120);
  return msg.slice(0, 120);
}
