<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class NocApplicationLog extends Model
{
    protected $table = 'noc_application_logs';

    protected $fillable = [
        'noc_application_id',
        'user_id',
        'action',
        'from_status',
        'to_status',
        'remarks',
    ];

    public function application()
    {
        return $this->belongsTo(NocApplication::class, 'noc_application_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
