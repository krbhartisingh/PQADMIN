'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Wallet, Plus, Minus } from 'lucide-react';

/**
 * QuizCreditsManager - Admin component to manage user quiz credits
 * Allows adding, deducting, or setting exact balance
 */
export default function QuizCreditsManager({ userId, userName, currentBalance, onUpdate }) {
  const [open, setOpen] = useState(false);
  const [operation, setOperation] = useState('add'); // 'add', 'deduct', 'set'
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async () => {
    setError('');
    setSuccess('');

    // Validation
    const numAmount = parseInt(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid positive number');
      return;
    }

    setLoading(true);

    try {
      let endpoint = '/api/admin/wallets/credits';
      let method = 'POST';
      let body = {};

      if (operation === 'set') {
        // Set exact balance
        method = 'PATCH';
        body = {
          userId,
          balance: numAmount,
          reason: reason || `Set balance to ${numAmount}`
        };
      } else {
        // Add or deduct
        body = {
          userId,
          amount: numAmount,
          type: operation,
          reason: reason || `${operation === 'add' ? 'Added' : 'Deducted'} ${numAmount} credits`
        };
      }

      const response = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(data.message);
        setAmount('');
        setReason('');
        
        // Call parent callback to refresh data
        if (onUpdate) {
          onUpdate(data.data.newBalance);
        }

        // Close dialog after 2 seconds
        setTimeout(() => {
          setOpen(false);
          setSuccess('');
        }, 2000);
      } else {
        setError(data.message || 'Failed to update credits');
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
      console.error('Update credits error:', err);
    } finally {
      setLoading(false);
    }
  };

  const getOperationLabel = () => {
    switch (operation) {
      case 'add':
        return 'Add Credits';
      case 'deduct':
        return 'Deduct Credits';
      case 'set':
        return 'Set Balance';
      default:
        return 'Manage Credits';
    }
  };

  const getOperationIcon = () => {
    switch (operation) {
      case 'add':
        return <Plus className="w-4 h-4" />;
      case 'deduct':
        return <Minus className="w-4 h-4" />;
      default:
        return <Wallet className="w-4 h-4" />;
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Wallet className="w-4 h-4 mr-2" />
          Manage Credits
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Manage Quiz Credits</DialogTitle>
          <DialogDescription>
            {userName && `User: ${userName}`}
            <br />
            Current Balance: <strong>{currentBalance || 0} credits</strong>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Operation Type */}
          <div className="space-y-2">
            <Label htmlFor="operation">Operation</Label>
            <Select value={operation} onValueChange={setOperation}>
              <SelectTrigger id="operation">
                <SelectValue placeholder="Select operation" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="add">Add Credits</SelectItem>
                <SelectItem value="deduct">Deduct Credits</SelectItem>
                <SelectItem value="set">Set Exact Balance</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Amount */}
          <div className="space-y-2">
            <Label htmlFor="amount">
              {operation === 'set' ? 'New Balance' : 'Amount'}
            </Label>
            <Input
              id="amount"
              type="number"
              min="0"
              placeholder={operation === 'set' ? 'Enter new balance' : 'Enter amount'}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            {operation !== 'set' && amount && (
              <p className="text-sm text-muted-foreground">
                New balance will be:{' '}
                <strong>
                  {operation === 'add'
                    ? (currentBalance || 0) + parseInt(amount || 0)
                    : Math.max(0, (currentBalance || 0) - parseInt(amount || 0))}
                </strong>
              </p>
            )}
          </div>

          {/* Reason */}
          <div className="space-y-2">
            <Label htmlFor="reason">Reason (optional)</Label>
            <Input
              id="reason"
              placeholder="Enter reason for adjustment"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>

          {/* Error Alert */}
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Success Alert */}
          {success && (
            <Alert>
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading || !amount}>
            {loading ? 'Processing...' : (
              <>
                {getOperationIcon()}
                <span className="ml-2">{getOperationLabel()}</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

