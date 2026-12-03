<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;
use Illuminate\Bus\Queueable;

class ReplacementLeaveMail extends Mailable
{
    use Queueable, SerializesModels;

    public $employee;
    
    public function __construct($employee)
    {
        $this->employee = $employee;
    }

    public function build()
    {
        return $this->subject('You Have Been Assigned as Leave Replacement')
                    ->view('emails.replacement-leave');
    }
}