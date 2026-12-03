<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;
use Illuminate\Bus\Queueable;

class CancelReplacementLeaveMail extends Mailable
{
    use Queueable, SerializesModels;

    public $employee;
    
    public function __construct($employee)
    {
        $this->employee = $employee;
    }

    public function build()
    {
        return $this->subject('Leave Replacement Assignment Cancelled')
                    ->view('emails.cancel-replacement-leave');
    }
}