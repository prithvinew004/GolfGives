"use client";

import { useEffect, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/shared/spinner";
import { adminFetch, adminPatch } from "@/lib/services/admin";
import { Users, Search, Pencil } from "lucide-react";

const roleBadge: Record<string, "default" | "secondary" | "outline"> = { admin: "default", organizer: "secondary", member: "outline" };

export function UserManagement() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editUser, setEditUser] = useState<any>(null);
  const [editRole, setEditRole] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminFetch("users").then(({ users }) => setUsers(users)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const filtered = users.filter((u) =>
    u.full_name?.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase())
  );

  const [editSubPlan, setEditSubPlan] = useState("");
  const [editSubStatus, setEditSubStatus] = useState("");

  const openEdit = (user: any) => {
    setEditUser(user);
    setEditRole(user.role);
    const sub = user.subscriptions?.[0];
    setEditSubPlan(sub?.plan || "");
    setEditSubStatus(sub?.status || "");
  };

  const saveEdit = async () => {
    if (!editUser) return;
    setSaving(true);
    try {
      await adminPatch("users", editUser.id, { role: editRole });
      if (editUser.subscriptions?.[0] && (editSubPlan || editSubStatus)) {
        const subUpdates: Record<string, string> = {};
        if (editSubPlan) subUpdates.plan = editSubPlan;
        if (editSubStatus) subUpdates.status = editSubStatus;
        await adminPatch("subscriptions", editUser.id, subUpdates);
      }
      setUsers((prev) => prev.map((u) => {
        if (u.id !== editUser.id) return u;
        const updated = { ...u, role: editRole };
        if (u.subscriptions?.[0]) {
          updated.subscriptions = [{ ...u.subscriptions[0], ...(editSubPlan && { plan: editSubPlan }), ...(editSubStatus && { status: editSubStatus }) }];
        }
        return updated;
      }));
      setEditUser(null);
    } catch {} finally { setSaving(false); }
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner className="h-10 w-10" /></div>;

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-4">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">User Management</CardTitle>
            <Badge variant="secondary" className="ml-2">{users.length}</Badge>
          </div>
          <div className="relative w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search users..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Donation %</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="w-[60px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((user) => {
                const sub = user.subscriptions?.[0];
                return (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.full_name || "—"}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell><Badge variant={roleBadge[user.role] || "outline"}>{user.role}</Badge></TableCell>
                    <TableCell>{sub ? <Badge variant="outline">{sub.plan}</Badge> : "—"}</TableCell>
                    <TableCell>{user.donation_percentage}%</TableCell>
                    <TableCell className="text-muted-foreground">{new Date(user.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => openEdit(user)}><Pencil className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {filtered.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No users found</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!editUser} onOpenChange={(open) => !open && setEditUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>{editUser?.full_name} — {editUser?.email}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Role</Label>
              <Select value={editRole} onValueChange={setEditRole}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="member">Member</SelectItem>
                  <SelectItem value="organizer">Organizer</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {editUser?.subscriptions?.[0] && (
              <>
                <div className="space-y-2">
                  <Label>Subscription Plan</Label>
                  <Select value={editSubPlan} onValueChange={setEditSubPlan}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="birdie">Birdie</SelectItem>
                      <SelectItem value="eagle">Eagle</SelectItem>
                      <SelectItem value="albatross">Albatross</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Subscription Status</Label>
                  <Select value={editSubStatus} onValueChange={setEditSubStatus}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                      <SelectItem value="past_due">Past Due</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditUser(null)}>Cancel</Button>
            <Button onClick={saveEdit} disabled={saving}>{saving ? "Saving..." : "Save Changes"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
