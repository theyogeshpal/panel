<?php

namespace App\Console;

use App\Console\Commands\DocumentExpiryReminder;
use App\Models\EmployeeDocument;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Console\Kernel as ConsoleKernel;

class Kernel extends ConsoleKernel
{
    /**
     * The Artisan commands provided by your application.
     *
     * @var array
     */
    protected $commands = [
        //
		Commands\DocumentExpiryReminder::class,
        Commands\OfficialDocumentExpiryReminder::class,
        Commands\EmployeeImmigrationExpiryReminder::class,

	];

    /**
     * Define the application's command schedule.
     *
     * @param  \Illuminate\Console\Scheduling\Schedule  $schedule
     * @return void
     */
    protected function schedule(Schedule $schedule)
    {
		$schedule->command('document:expiry')->everyMinute();
        $schedule->command('officialDocument:expiry')->everyMinute();
        $schedule->command('employeeImmigration:expiry')->everyMinute();

        // हर साल 1 जनवरी रात 12 बजे चलेगा
        // $schedule->command('leave:reset')->yearlyOn(1, 1, '00:00');
        // $schedule->command('leave:reset')->yearlyOn(5, 19, '15:40'); // 19-05 को भी चलेगा, ताकि 2023 के बचे हुए छुट्टियों को भी reset किया जा सके
        // $schedule->command('leave:reset')->dailyAt('16:08')->withoutOverlapping();
        // $schedule->command('leave:reset')->dailyAt('16:07')->withoutOverlapping();
	}

    /**
     * Register the commands for the application.
     *
     * @return void
     */
    protected function commands()
    {
        $this->load(__DIR__.'/Commands');

        require base_path('routes/console.php');
    }
}
