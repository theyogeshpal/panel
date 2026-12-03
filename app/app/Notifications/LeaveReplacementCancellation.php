<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class LeaveReplacementCancellation extends Notification
{
    use Queueable;

    public $leaveRequest;

    public function __construct($leaveRequest)
    {
        $this->leaveRequest = $leaveRequest;
    }

    public function via($notifiable)
    {
        return ['database'];
    }

    public function toArray($notifiable)
    {
        $employeeName = trim(
            $this->leaveRequest->prefix_name . ' ' .
            $this->leaveRequest->first_name . ' ' .
            $this->leaveRequest->last_name
        );

        return [
            'data' => $employeeName . ' has cancelled the leave.',
            'link' => '#',
        ];
    }
}